(function(){
var C=window.YAPA||{};
var links=document.querySelectorAll("[data-apk]"),i,a,c;
for(i=0;i<links.length;i++){a=links[i];c=C[a.getAttribute("data-apk")];
  if(c&&c.listo){a.href=c.archivo;a.setAttribute("download","");a.removeAttribute("aria-disabled");a.onclick=null;}}
var notes=document.querySelectorAll("[data-nota]");
for(i=0;i<notes.length;i++){var n=notes[i],k=n.getAttribute("data-nota");
  var ok=k==="todos"?Object.keys(C).every(function(x){return C[x].listo;}):(C[k]&&C[k].listo);if(ok)n.hidden=true;}
})();
