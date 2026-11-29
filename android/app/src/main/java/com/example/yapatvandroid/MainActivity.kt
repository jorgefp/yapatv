package com.example.yapatvandroid

import android.app.ActivityManager
import android.content.Context
import android.media.MediaCodecList
import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.yapatvandroid.ui.theme.YapaTvAndroidTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

private const val TAG = "DeviceDiagnostics"
private const val PUBLIC_IP_SERVICE = "https://api64.ipify.org"

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            YapaTvAndroidTheme {
                DeviceDiagnosticsScreen()
            }
        }
    }
}

private data class DeviceDetails(
    val deviceModel: String,
    val processor: String,
    val processorCores: Int,
    val supportedAbis: String,
    val totalRam: Long,
    val availableRam: Long,
    val totalStorage: Long,
    val availableStorage: Long,
    val hardwareVideoDecoders: List<String>,
)

private data class NetworkDetails(
    val connectionType: String,
    val internetStatus: String,
    val privateIps: List<String>,
)

@androidx.compose.runtime.Composable
private fun DeviceDiagnosticsScreen() {
    val context = LocalContext.current
    var deviceDetails by remember { mutableStateOf<DeviceDetails?>(null) }
    var networkDetails by remember { mutableStateOf(readNetworkDetails(context)) }
    var publicIp by remember { mutableStateOf<String?>(null) }
    var publicIpError by remember { mutableStateOf(false) }
    var isLoadingPublicIp by remember { mutableStateOf(true) }
    var publicIpRefresh by remember { mutableIntStateOf(0) }
    val mainHandler = remember { Handler(Looper.getMainLooper()) }
    val connectivityManager = remember {
        context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    }

    LaunchedEffect(Unit) {
        deviceDetails = withContext(Dispatchers.IO) {
            readDeviceDetails(context)
        }
    }

    LaunchedEffect(publicIpRefresh) {
        isLoadingPublicIp = true
        publicIpError = false
        try {
            publicIp = withContext(Dispatchers.IO) { fetchPublicIp() }
        } catch (error: Exception) {
            Log.w(TAG, "Could not retrieve public IP address", error)
            publicIp = null
            publicIpError = true
        } finally {
            isLoadingPublicIp = false
        }
    }

    DisposableEffect(connectivityManager) {
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                mainHandler.post { networkDetails = readNetworkDetails(context) }
            }

            override fun onLost(network: Network) {
                mainHandler.post { networkDetails = readNetworkDetails(context) }
            }

            override fun onCapabilitiesChanged(
                network: Network,
                networkCapabilities: NetworkCapabilities,
            ) {
                mainHandler.post { networkDetails = readNetworkDetails(context) }
            }

            override fun onLinkPropertiesChanged(network: Network, linkProperties: LinkProperties) {
                mainHandler.post { networkDetails = readNetworkDetails(context) }
            }
        }
        var registered = false
        try {
            connectivityManager.registerDefaultNetworkCallback(callback)
            registered = true
        } catch (error: RuntimeException) {
            Log.w(TAG, "Could not observe network changes", error)
        }
        onDispose {
            if (registered) {
                connectivityManager.unregisterNetworkCallback(callback)
            }
        }
    }

    Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text(
                text = "YAPA Tv",
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = "Información del dispositivo",
                style = MaterialTheme.typography.titleMedium,
            )

            val details = deviceDetails
            if (details == null) {
                CircularProgressIndicator()
            } else {
                InfoCard(title = "Hardware") {
                    InfoLine("Dispositivo", details.deviceModel)
                    InfoLine("Procesador", details.processor)
                    InfoLine("Núcleos disponibles", details.processorCores.toString())
                    InfoLine("Arquitecturas", details.supportedAbis)
                    InfoLine("RAM total", formatBytes(details.totalRam))
                    InfoLine("RAM disponible", formatBytes(details.availableRam))
                    InfoLine("Almacenamiento interno", formatBytes(details.availableStorage) +
                        " disponible de " + formatBytes(details.totalStorage))
                }

                InfoCard(title = "Decodificación de video por hardware") {
                    if (details.hardwareVideoDecoders.isEmpty()) {
                        Text("No se detectaron decodificadores de video por hardware.")
                    } else {
                        InfoLine("Decodificadores detectados", details.hardwareVideoDecoders.size.toString())
                        details.hardwareVideoDecoders.forEach { decoder ->
                            Text("• $decoder", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                    Text(
                        text = "Android informa los decodificadores de video disponibles; no necesariamente cuántos pueden funcionar a la vez.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }

            InfoCard(title = "Conexión") {
                InfoLine("Estado", networkDetails.internetStatus)
                InfoLine("Tipo", networkDetails.connectionType)
                InfoLine(
                    "IP privada",
                    networkDetails.privateIps.takeIf { it.isNotEmpty() }?.joinToString("\n")
                        ?: "No disponible",
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text("IP pública", fontWeight = FontWeight.SemiBold)
                    when {
                        isLoadingPublicIp -> CircularProgressIndicator(
                            modifier = Modifier.height(20.dp),
                            strokeWidth = 2.dp,
                        )
                        publicIp != null -> Text(publicIp.orEmpty())
                        publicIpError -> Text("No disponible")
                    }
                }
                if (publicIpError) {
                    Button(onClick = { publicIpRefresh++ }) {
                        Text("Reintentar")
                    }
                }
                Text(
                    text = "La IP pública se consulta a api64.ipify.org, un servicio externo que recibe la solicitud para devolverla.",
                    style = MaterialTheme.typography.bodySmall,
                )
                Text(
                    text = "Android puede ocultar la dirección IP privada en algunas redes o configuraciones VPN.",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}

@androidx.compose.runtime.Composable
private fun InfoCard(title: String, content: @androidx.compose.runtime.Composable () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(title, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            content()
        }
    }
}

@androidx.compose.runtime.Composable
private fun InfoLine(label: String, value: String) {
    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(label, fontWeight = FontWeight.SemiBold)
        Text(value, style = MaterialTheme.typography.bodyMedium)
    }
}

private fun readDeviceDetails(context: Context): DeviceDetails {
    val memoryManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    val memoryInfo = ActivityManager.MemoryInfo().also(memoryManager::getMemoryInfo)
    val storage = StatFs(Environment.getDataDirectory().absolutePath)
    val processor = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        Build.SOC_MODEL.takeIf { it.isNotBlank() } ?: Build.HARDWARE
    } else {
        Build.HARDWARE
    }

    return DeviceDetails(
        deviceModel = "${Build.MANUFACTURER} ${Build.MODEL}".trim(),
        processor = processor.ifBlank { "No disponible" },
        processorCores = Runtime.getRuntime().availableProcessors(),
        supportedAbis = Build.SUPPORTED_ABIS.joinToString().ifBlank { "No disponible" },
        totalRam = memoryInfo.totalMem,
        availableRam = memoryInfo.availMem,
        totalStorage = storage.blockCountLong * storage.blockSizeLong,
        availableStorage = storage.availableBlocksLong * storage.blockSizeLong,
        hardwareVideoDecoders = findHardwareVideoDecoders(),
    )
}

private fun findHardwareVideoDecoders(): List<String> {
    return try {
        MediaCodecList(MediaCodecList.ALL_CODECS).codecInfos
            .asSequence()
            .filterNot { it.isEncoder }
            .mapNotNull { codec ->
                val videoTypes = codec.supportedTypes
                    .filter { it.startsWith("video/", ignoreCase = true) }
                val isHardware = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    codec.isHardwareAccelerated
                } else {
                    !codec.name.contains("google", ignoreCase = true) &&
                        !codec.name.contains("software", ignoreCase = true) &&
                        !codec.name.startsWith("c2.android", ignoreCase = true)
                }
                if (videoTypes.isEmpty() || !isHardware) {
                    null
                } else {
                    "${codec.name} (${videoTypes.joinToString()})"
                }
            }
            .distinct()
            .toList()
    } catch (error: RuntimeException) {
        Log.w(TAG, "Could not list hardware video decoders", error)
        emptyList()
    }
}

private fun readNetworkDetails(context: Context): NetworkDetails {
    val connectivityManager = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val network = connectivityManager.activeNetwork
        ?: return NetworkDetails("Desconectado", "Sin conexión a Internet", emptyList())
    val capabilities = connectivityManager.getNetworkCapabilities(network)
        ?: return NetworkDetails("Desconocido", "No se pudo comprobar", emptyList())
    val linkProperties = connectivityManager.getLinkProperties(network)
    val types = buildList {
        if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) add("Wi-Fi")
        if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) add("Datos móviles")
        if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) add("Ethernet")
        if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) add("VPN")
    }
    val hasInternet = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    val isValidated = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    val privateIps = linkProperties?.linkAddresses
        ?.map { it.address }
        ?.filterNot { it.isLoopbackAddress || it.isLinkLocalAddress }
        ?.map { it.hostAddress.orEmpty().substringBefore('%') }
        ?.filter { it.isNotBlank() }
        ?.distinct()
        .orEmpty()

    return NetworkDetails(
        connectionType = types.joinToString().ifBlank { "No disponible" },
        internetStatus = when {
            isValidated -> "Conectado a Internet"
            hasInternet -> "Conectado, Internet no verificado"
            else -> "Sin acceso a Internet"
        },
        privateIps = privateIps,
    )
}

private fun fetchPublicIp(): String {
    val connection = URL(PUBLIC_IP_SERVICE).openConnection() as HttpURLConnection
    connection.connectTimeout = 8_000
    connection.readTimeout = 8_000
    connection.requestMethod = "GET"
    return try {
        val responseCode = connection.responseCode
        if (responseCode !in 200..299) {
            throw IllegalStateException("Public IP service returned HTTP $responseCode")
        }
        connection.inputStream.bufferedReader().use { reader ->
            reader.readLine()?.trim()?.takeIf { it.isNotBlank() }
                ?: throw IllegalStateException("Public IP service returned an empty response")
        }
    } finally {
        connection.disconnect()
    }
}

private fun formatBytes(bytes: Long): String {
    val gibibytes = bytes / (1024.0 * 1024.0 * 1024.0)
    return if (gibibytes >= 1.0) {
        String.format(Locale.getDefault(), "%.1f GB", gibibytes)
    } else {
        String.format(Locale.getDefault(), "%.0f MB", bytes / (1024.0 * 1024.0))
    }
}
