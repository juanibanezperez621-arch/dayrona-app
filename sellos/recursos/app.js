window.DAYRONA_WEB=true;
(function(){
"use strict";
var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
var enc=new TextEncoder();
function sha256hex(str){
  var bytes=enc.encode(str),l=bytes.length;
  var n=((l+9+63)>>6)<<6,m=new Uint8Array(n);
  m.set(bytes);m[l]=0x80;
  var dv=new DataView(m.buffer);
  dv.setUint32(n-8,Math.floor(l/0x20000000));dv.setUint32(n-4,(l<<3)>>>0);
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var W=new Array(64);
  for(var off=0;off<n;off+=64){
    for(var t=0;t<16;t++)W[t]=dv.getUint32(off+t*4);
    for(t=16;t<64;t++){
      var a15=W[t-15],a2=W[t-2];
      var s0=((a15>>>7)|(a15<<25))^((a15>>>18)|(a15<<14))^(a15>>>3);
      var s1=((a2>>>17)|(a2<<15))^((a2>>>19)|(a2<<13))^(a2>>>10);
      W[t]=(W[t-16]+s0+W[t-7]+s1)>>>0;
    }
    var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(t=0;t<64;t++){
      var S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7));
      var ch=(e&f)^(~e&g);
      var t1=(h+S1+ch+K[t]+W[t])>>>0;
      var S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10));
      var mj=(a&b)^(a&c)^(b&c);
      var t2=(S0+mj)>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
    }
    H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
  }
  var out="";for(var i=0;i<8;i++)out+=("00000000"+H[i].toString(16)).slice(-8);
  return out;
}
/* ===== Claves: PBKDF2 con sal. Nunca se guarda una contraseña o un código tal cual. ===== */
function hex(u){return Array.prototype.map.call(u,function(x){return("0"+x.toString(16)).slice(-2);}).join("");}
function azar(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return a;}
function numAzar(max){var lim=Math.floor(4294967296/max)*max,v=new Uint32Array(1);do{crypto.getRandomValues(v);}while(v[0]>=lim);return v[0]%max;}
async function derivar(pw,sal){
  if(window.crypto&&crypto.subtle){
    var k=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveBits"]);
    return "p"+hex(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(sal),iterations:210000},k,256)));
  }
  var h=sha256hex(sal+"|"+pw);for(var i=0;i<20000;i++)h=sha256hex(h+sal);return "s"+h;
}
async function guardarClave(pw){var s=hex(azar(16));return{s:s,h:await derivar(pw,s)};}
async function esClave(pw,c){return !!c&&(await derivar(pw,c.s))===c.h;}
function codigoFacil(c){return /^(\d)\1+$/.test(c)||"01234567890123".indexOf(c)>=0||"98765432109876".indexOf(c)>=0||/^(\d\d)\1+$/.test(c)||/^(\d\d\d)\1$/.test(c);}
function nuevoCodigo(n){var c;do{c="";for(var i=0;i<n;i++)c+=numAzar(10);}while(codigoFacil(c));return c;}
function nuevaRecuperacion(){var L="ABCDEFGHJKMNPQRSTUVWXYZ23456789",r="";for(var i=0;i<12;i++){if(i&&i%4===0)r+="-";r+=L[numAzar(L.length)];}return r;}

/* ===== Datos (prototipo: solo en este navegador) ===== */
var KEY="dayrona-v2",TOTAL=10,MIN=60000,DIA=86400000,INACT_EMP=15*MIN,INACT_ROC=5*MIN;
var WEB=!!window.DAYRONA_WEB,APP=document.documentElement.dataset.app||"";
function enlaceApp(a){return WEB?new URL("../"+a+"/",APP?location.href:new URL("x/",location.href)).href:"https://claude.ai/artifact/BRmjSwNzc124cnX1CYHeUW#"+a;}
function instalada(){return matchMedia("(display-mode:standalone)").matches||navigator.standalone===true;}
function inicial(){var n=Date.now();return{
  rocio:null,recuperar:null,salEmp:hex(azar(16)),
  premio:"1 pizza mediana gratis",premioOk:false,
  negocio:{titular:"María del Rocío Navarro Gálvez",nif:"",domicilio:"",email:"info@pizzeriadayrona.com",servidor:""},
  empleados:{},clientes:{
    ej1:{id:"ej1",nombre:"Marta (ejemplo)",email:"marta@ejemplo.es",clave:null,sellos:[n-12*DIA,n-6*DIA,n-2*DIA],premios:0,alta:n-20*DIA},
    ej2:{id:"ej2",nombre:"Javi (ejemplo)",email:"javi@ejemplo.es",clave:null,sellos:[27,24,21,18,15,12,9,6,3].map(function(d){return n-d*DIA;}),premios:1,alta:n-60*DIA}},
  registro:[],fallos:{},cookies:null,visitas:{},emailRec:"",sesCli:null,sesEmp:null,instVisto:{}};}
var S=inicial();
function leer(){try{var p=JSON.parse(localStorage.getItem(KEY)||"null");if(p&&p.clientes&&p.empleados)S=p;}catch(e){}}
function guardar(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
leer();
function nuevoCodSello(){var c;do{c=nuevoCodigo(4);}while(Object.values(S.empleados).some(function(e){return e.sello===c;}));return c;}
Object.values(S.empleados).forEach(function(e){if(!e.sello)e.sello=nuevoCodSello();});delete S.codSellos;delete S.cadaSello;
try{localStorage.removeItem("dayrona-apps-v1");localStorage.removeItem("dayrona-sellos-v1");}catch(e){}
/* Si está abierta en dos pestañas, las dos trabajan con los mismos datos */
window.addEventListener("storage",function(e){if(e.key===KEY){leer();if(!modalOn)pintar();}});

/* ===== Utilidades ===== */
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
var fF=new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
var tA;function aviso(t,mal){var a=$("aviso");a.textContent=t;a.className="aviso"+(mal?" mal":"");a.hidden=false;clearTimeout(tA);tA=setTimeout(function(){a.hidden=true;},3200);}
function apuntar(que,quien,sobre){S.registro.unshift({t:Date.now(),que:que,quien:quien||"",sobre:sobre||""});S.registro.length=Math.min(S.registro.length,300);}
function plural(n,u,v){return n+" "+(n===1?u:v);}
function tapar(e){var p=e.split("@");return p[0].slice(0,2)+"•••@"+p[1];}
function sinTildes(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
/* 5 fallos seguidos bloquean 1 minuto; luego 2, 4, 8... */
function bloqueo(k){var f=S.fallos[k];return f&&f.hasta>Date.now()?Math.ceil((f.hasta-Date.now())/1000):0;}
function textoBloqueo(s){return "Demasiados intentos. Espera "+(s>60?Math.ceil(s/60)+" minutos.":s+" segundos.");}
function fallo(k,msg,donde){var f=S.fallos[k]||{n:0,v:0,hasta:0};f.n++;if(f.n>=5){f.hasta=Date.now()+MIN*Math.pow(2,Math.min(f.v,6));f.v++;f.n=0;apuntar("bloqueo","",donde);}S.fallos[k]=f;guardar();var b=bloqueo(k);return b?textoBloqueo(b):msg+(f.n>=3?" Te "+(5-f.n===1?"queda 1 intento.":"quedan "+(5-f.n)+" intentos."):"");}
function acierto(k){delete S.fallos[k];}

var I={
 pizza:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21 3.500 6.500C8.500 3 15.500 3 20.500 6.500z"/><path d="M5.200 9.300c4-2.500 9.600-2.500 13.600 0"/><circle cx="10" cy="12.500" r="1"/><circle cx="14" cy="13" r="1"/></svg>',
 sello:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 20h14M6 16h12v-2.500a2 2 0 0 0-2-2h-2.500l1-4a2.600 2.600 0 1 0-5 0l1 4H8a2 2 0 0 0-2 2z"/></svg>',
 llave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/></svg>'};
/* Dibujo de fondo propio: porciones, tomates, champiñones y hojas */
var DECO=(function(){var f=['<path d="M0 16-12-9c7-6 17-6 24 0z"/><circle cx="-3" cy="-3" r="2"/><circle cx="4" cy="0" r="2"/>','<circle r="11"/><circle r="7"/><path d="M0-7V7M-7 0H7"/>','<path d="M-11 0a11 9 0 0 1 22 0zM-4 0v9h8V0"/>','<path d="M-12 8C-10-8 6-12 12-10 12 2 2 12-12 8zM-9 6 8-7"/>'],o="";
 for(var i=0;i<44;i++){var c=i%11,r=Math.floor(i/11);o+='<g transform="translate('+(30+c*62+(r%2)*30)+" "+(24+r*58)+") rotate("+(i*47%360)+')">'+f[(i*3+r)%4]+"</g>";}
 return '<svg class="deco" viewBox="0 0 680 220" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round">'+o+"</g></svg>";})();
function pizza(n,nuevo){
  function pt(r,g){var a=(g-90)*Math.PI/180;return (100+r*Math.cos(a)).toFixed(1)+" "+(100+r*Math.sin(a)).toFixed(1);}
  function cuna(r,a,b){return "M100 100L"+pt(r,a)+"A"+r+" "+r+" 0 0 1 "+pt(r,b)+"Z";}
  var o="";for(var i=0;i<TOTAL;i++){var a=i*36+1.500,b=i*36+34.500,m=i*36+18;
    if(i<n){o+='<g'+(i===nuevo?' class="nuevo"':"")+'><path class="c" d="'+cuna(94,a,b)+'"/><path class="q" d="'+cuna(83,a,b)+'"/>';
      [[66,-7],[48,6],[72,9]].forEach(function(p){var q=pt(p[0],m+p[1]).split(" ");o+='<circle class="p" cx="'+q[0]+'" cy="'+q[1]+'" r="5.500"/>';});
      var h=pt(58,m+(i%2?-10:11)).split(" ");o+='<ellipse class="h" cx="'+h[0]+'" cy="'+h[1]+'" rx="4" ry="2" transform="rotate('+m+" "+h.join(" ")+')"/></g>';}
    else{var t=pt(66,m).split(" ");o+='<path class="v" d="'+cuna(94,a,b)+'"/><text class="n" x="'+t[0]+'" y="'+(+t[1]+4)+'">'+(i===TOTAL-1?"Gratis":i+1)+"</text>";}}
  return '<svg class="pizza" viewBox="0 0 200 200" role="img" aria-label="'+n+' de '+TOTAL+' sellos">'+o+"</svg>";}
function qr(el,t){if(!el)return;el.textContent="";try{new QRCode(el,{text:t,width:360,height:360,colorDark:"#111111",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});el.removeAttribute("title");}catch(e){el.textContent="Código QR";}}

/* ===== Pantallas ===== */
var VISTAS=["inicio","clientes","empleados","rocio","privacidad","cookies","aviso-legal"],vista="inicio",antes="inicio";
var directo=!!APP||/^#(clientes|empleados|rocio)$/.test(location.hash);
var tab={c:"tarjeta",r:"resumen",e:"inicio"},verSello=false,registro=false,buscar="",fichaId=null,nuevoSello=-1,rocioT=0,olvido=false,empInst=false;
function ir(v){if(WEB&&["clientes","empleados","rocio"].indexOf(v)>=0&&v!==APP){location.href=enlaceApp(v);return;}if(location.hash==="#"+v)ruta();else location.hash=v;}
function ruta(){var v=location.hash.slice(1);if(VISTAS.indexOf(v)<0||v==="inicio"||(WEB&&["clientes","empleados","rocio"].indexOf(v)>=0))v=APP||"inicio";
  if(["privacidad","cookies","aviso-legal"].indexOf(v)>=0&&["privacidad","cookies","aviso-legal"].indexOf(vista)<0)antes=vista;
  var legal=["privacidad","cookies","aviso-legal"].indexOf(v)>=0;
  if(v!==vista){if(!legal&&v!=="rocio")rocioT=0;fichaId=null;buscar="";}
  vista=v;cerrar();
  if(v==="clientes"&&S.cookies&&S.cookies.est){var d=new Date().toISOString().slice(0,10);S.visitas[d]=(S.visitas[d]||0)+1;guardar();}
  pintar();window.scrollTo(0,0);}
window.addEventListener("hashchange",ruta);
function empleado(){var s=S.sesEmp;if(!s)return null;var e=S.empleados[s.id];if(!e||!e.activo||e.v!==s.v||Date.now()-s.t>INACT_EMP){S.sesEmp=null;guardar();return null;}return e;}
function esRocio(){return rocioT&&Date.now()-rocioT<INACT_ROC;}
["pointerdown","keydown"].forEach(function(ev){document.addEventListener(ev,function(){if(esRocio())rocioT=Date.now();if(vista==="empleados"&&empleado()){S.sesEmp.t=Date.now();guardar();}},{passive:true});});
setInterval(function(){if(rocioT&&!esRocio()){rocioT=0;if(vista==="rocio"){cerrar();pintar();aviso("Zona de Rocío cerrada por inactividad");}}
  if(S.sesEmp&&!empleado()&&vista==="empleados"){verSello=false;fichaId=null;cerrar();pintar();aviso("Sesión cerrada. Vuelve a poner tu código.");}},5000);

function cab(cls,app,tit,der){return '<header class="top '+cls+'">'+DECO+'<div class="in"><div class="row"><span class="marca">Dayrona</span>'+(der||(directo?"":'<button class="txt" data-ir="inicio">Volver al inicio</button>'))+'</div><p style="font-weight:500">'+app+'</p><h1>'+tit+"</h1></div></header>";}
function campo(id,lab,tipo,extra,ay){return '<div class="campo"><label for="'+id+'">'+lab+'</label><input id="'+id+'" type="'+tipo+'" '+(extra||"")+">"+(ay?'<span class="muted">'+ay+"</span>":"")+"</div>";}
function codigo(id,lab,n,ay){return campo(id,lab,"password",'class="cod" inputmode="numeric" autocomplete="off" maxlength="'+n+'" required',ay);}
var VER='<button type="button" class="txt" data-a="ver" style="padding:0">Mostrar lo que escribo</button>';
function form(id,dentro,boton,cls){return '<form class="'+(cls==null?"card":cls)+'" data-f="'+id+'" novalidate style="display:flex;flex-direction:column;gap:14px">'+dentro+'<p class="err" role="alert"></p><button class="btn">'+boton+"</button></form>";}
function pie(){return '<nav class="pie" aria-label="Información legal"><button class="txt" data-ir="aviso-legal">Aviso legal</button><button class="txt" data-ir="privacidad">Privacidad</button><button class="txt" data-ir="cookies">Cookies</button><button class="txt" data-a="cookies-conf">Configurar cookies</button></nav>';}
function menu(k,l){return '<nav class="nav" aria-label="Secciones"><div>'+l.map(function(x){return '<button data-tab="'+k+":"+x[0]+'" aria-current="'+(tab[k]===x[0])+'">'+x[1]+"</button>";}).join("")+"</div></nav>";}

function pintar(){
  var foco=document.activeElement&&document.activeElement.id,h={inicio:vInicio,clientes:vClientes,empleados:vEmpleados,rocio:vRocio,privacidad:vPriv,cookies:vCook,"aviso-legal":vAviso}[vista]();
  $("app").innerHTML=h;
  if(foco==="buscar"&&$("buscar")){$("buscar").focus();$("buscar").setSelectionRange(buscar.length,buscar.length);}
  var c=S.sesCli&&S.clientes[S.sesCli];if($("qrc")&&c)qr($("qrc"),"dayrona:"+c.id);if($("qrp"))qr($("qrp"),enlaceApp("clientes"));
  nuevoSello=-1;if(!modalOn)capaCookies();
}
function vInicio(){return '<header class="top home">'+DECO+'<div class="in"><h1 class="marca">Dayrona</h1><p>Diez pedidos, un premio. Pizzería en Águilas desde 1992.</p></div></header><main class="main">'
  +'<button class="puerta" data-ir="clientes"><span class="ic">'+I.pizza+'</span><span><b>Dayrona Clientes</b><span>Tu tarjeta de sellos</span></span></button>'
  +'<button class="puerta" data-ir="empleados"><span class="ic o">'+I.sello+'</span><span><b>Dayrona Empleados</b><span>Poner sellos y dar premios</span></span></button>'
  +'<button class="puerta" data-ir="rocio"><span class="ic b">'+I.llave+'</span><span><b>Zona de Rocío</b><span>Empleados, códigos y premio</span></span></button>'
  +pie()+'<p class="nota">Prototipo. Los datos se guardan solo en este móvil.</p></main>';}

/* ----- Instalar ----- */
function vInstalar(app,sig){var c=app==="clientes",nom=c?"Dayrona Clientes":"Dayrona Empleados";
  return '<header class="top tienda '+(c?"":"emp")+'">'+DECO+'<div class="in">'+(directo?"":'<button class="txt" data-ir="inicio">Volver al inicio</button>')+'<div class="icono '+(c?"":"o")+'">'+(c?I.pizza:I.sello)+'</div><h1>'+nom+'</h1><p>'+(c?"Tu tarjeta de sellos, siempre en el móvil":"Pon sellos y da premios con un toque")+'</p></div></header><main class="main"><section class="card"><button class="btn gordo" data-a="instalar:'+app+'">Instalar en mi móvil</button><button class="btn linea" data-a="'+sig+'">Seguir sin instalar</button></section><section class="card"><ul class="ventajas">'+(c?["Se abre desde su icono, como cualquier app","Un sello por pedido, sin tarjetas de papel","Gratis y sin códigos: solo tu email y una contraseña"]:["Se abre desde su icono, al lado de la caja","Tu código para poner sellos, siempre a mano","Solo entra quien Rocío ha dado de alta"]).map(function(x){return "<li>"+x+"</li>";}).join("")+"</ul></section>"+(c?pie():"")+"</main>";}

/* ----- Clientes ----- */
function abierto(){var p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",weekday:"short",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});return p.weekday!=="Wed"&&+p.hour>=19;}
function vClientes(){
  var c=S.sesCli&&S.clientes[S.sesCli];
  if(!instalada()&&!S.instVisto.c&&!c)return vInstalar("clientes","inst-no:c");
  if(!c)return cab("","Dayrona Clientes",registro?"Hazte socio":"Entra en tu tarjeta")+'<main class="main">'+(registro
    ?form("alta",campo("a-nom","Nombre","text",'autocomplete="name" maxlength="40"')+campo("a-mail","Email","email",'autocomplete="email" inputmode="email" maxlength="120"')+campo("a-pw","Crea una contraseña","password",'autocomplete="new-password" maxlength="100"',"Mínimo 8 caracteres.")+VER+'<label class="casilla"><input type="checkbox" id="a-ok"><span>Tengo 16 años o más y he leído la <a href="#privacidad">política de privacidad</a>.</span></label>',"Crear mi tarjeta")+'<button class="btn linea" data-a="registro">Ya tengo tarjeta</button>'
    :form("entrar",campo("e-mail","Email","email",'autocomplete="email" inputmode="email" value="'+esc(S.cookies&&S.cookies.pref?S.emailRec:"")+'"')+campo("e-pw","Contraseña","password",'autocomplete="current-password"')+VER,"Iniciar sesión")+'<button class="btn linea" data-a="registro">Hazte socio, es gratis</button><button class="txt" style="text-align:center" data-a="olvide">He olvidado mi contraseña</button>')+pie()+"</main>";
  var n=c.sellos.length,f=TOTAL-n,h;
  if(tab.c==="tarjeta")h=""
    +'<section class="card">'+pizza(n,nuevoSello)+'<p class="cuenta">'+n+"<small>/"+TOTAL+'</small></p><p style="text-align:center">'+(f<=0?"<b>¡Pizza completa!</b> Pide tu premio: <b>"+esc(S.premio)+"</b>.":"Te "+(f===1?"falta":"faltan")+" <b>"+plural(f,"sello","sellos")+"</b> para tu premio: <b>"+esc(S.premio)+"</b>.")+'</p></section><section class="card"><div class="socio"><div class="qr" id="qrc"></div><div><h2>'+esc(c.nombre)+'</h2><p class="muted">Enseña esta pantalla al pagar o di tu nombre, y te ponemos el sello.</p></div></div></section>';
  else if(tab.c==="local"){var a=abierto();h='<section class="card"><div class="row"><h2>Horario</h2><span class="chip '+(a?"si":"no")+'">'+(a?"Abierto ahora":"Cerrado ahora")+'</span></div><div class="lista"><div class="row"><span>De jueves a martes</span><b>19:00 – 00:00</b></div><div class="row"><span>Miércoles</span><b>Cerrado</b></div></div></section><section class="card"><h2>Dónde estamos</h2><p>Calle Alfonso Ortega Carmona, 2<br>30880 Águilas (Murcia)</p><a class="btn oscuro" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=37.407418,-1.576622">Cómo llegar</a><a class="btn" target="_blank" rel="noopener" href="https://pizzeriadayrona.com/realizar-pedido">Pedir en la web</a><a class="btn linea" href="tel:+34968448596">Llamar al 968 448 596</a></section>';}
  else h='<section class="card"><h2>Mi cuenta</h2><div class="lista"><div class="row"><span>Nombre</span><b>'+esc(c.nombre)+'</b></div><div class="row"><span>Email</span><b style="overflow-wrap:anywhere;text-align:right">'+esc(c.email)+'</b></div><div class="row"><span>Premios recibidos</span><b>'+c.premios+'</b></div></div><button class="btn solo-web" data-a="instalar:clientes">Instalar en mi móvil</button><button class="btn linea" data-a="cambiar-pw">Cambiar contraseña</button><button class="btn linea" data-a="salir-cli">Cerrar sesión</button><button class="btn rojo" data-a="borrar-cli">Borrar mi cuenta y mis datos</button></section>'+pie();
  return cab("","Dayrona Clientes",{tarjeta:"Tu tarjeta",local:"El local",cuenta:"Mi cuenta"}[tab.c])+'<main class="main">'+h+"</main>"+menu("c",[["tarjeta","Tarjeta"],["local","El local"],["cuenta","Mi cuenta"]]);}

/* ----- Empleados ----- */
function vEmpleados(){
  var e=empleado();
  if(!e)return cab("emp","Dayrona Empleados","Escribe tu código")+'<main class="main">'+form("emp",codigo("p-cod","Tu código de empleado",6,"Son 6 números. Te lo da Rocío al darte de alta.")+VER,"Entrar")+"</main>";
  var sal='<button class="txt" data-a="salir-emp">Salir</button>';
  if(empInst&&!instalada())return vInstalar("empleados","inst-fin");
  var c=fichaId&&S.clientes[fichaId];
  if(c){var n=c.sellos.length,u=S.registro[0],puede=u&&u.que==="sello"&&u.quien===e.nombre&&u.cid===c.id&&Date.now()-u.t<2*MIN;
    return cab("emp","Dayrona Empleados",esc(c.nombre),'<button class="txt" data-a="ficha:">Volver a la lista</button>')+'<main class="main"><section class="card">'+pizza(n,nuevoSello)+'<p class="cuenta">'+n+"<small>/"+TOTAL+"</small></p>"+(n>=TOTAL?'<p style="text-align:center">Entrega: <b>'+esc(S.premio)+'</b></p><button class="btn" data-a="pedir:premio">Dar el premio</button>':'<button class="btn" data-a="pedir:sello">Poner un sello</button>')+(puede?'<button class="btn linea" data-a="deshacer">Deshacer el último sello</button>':"")+"</section></main>";}
  var hoy=new Date().setHours(0,0,0,0),M=S.registro.filter(function(x){return x.quien===e.nombre&&(x.que==="sello"||x.que==="premio");}),h,
    listos=Object.values(S.clientes).filter(function(c){return c.sellos.length>=TOTAL;});
  function mov(l,vacio){return '<div class="lista">'+(l.map(function(x){return '<div class="row"><span><b>'+esc(x.sobre)+'</b><br><span class="muted">'+fF.format(x.t)+'</span></span><span class="chip '+(x.que==="premio"?"si":"")+'">'+(x.que==="premio"?"Premio":"Sello")+"</span></div>";}).join("")||'<p class="muted">'+vacio+"</p>")+"</div>";}
  if(tab.e==="inicio")h='<section class="card"><h2>Tu código para poner sellos</h2><div class="clave" aria-live="polite">'+(verSello?esc(e.sello):"••••")+'</div><button class="btn linea" data-a="ver-sello">'+(verSello?"Ocultar mi código":"Ver mi código")+'</button><p class="muted">Es solo tuyo. Cada sello queda a tu nombre, así que no lo enseñes.</p></section><button class="btn gordo" data-tab="e:clientes">Poner un sello</button>'
    +'<section class="card"><div class="cifras dos"><div><b>'+M.filter(function(x){return x.que==="sello"&&x.t>=hoy;}).length+"</b><span>sellos tuyos hoy</span></div><div><b>"+M.filter(function(x){return x.que==="premio"&&x.t>=hoy;}).length+'</b><span>premios dados hoy</span></div></div></section>'
    +(listos.length?'<section class="card"><h2>Tienen premio pendiente</h2><div class="lista">'+listos.map(function(c){return '<button class="row" data-a="ficha:'+esc(c.id)+'"><b>'+esc(c.nombre)+'</b><span class="chip si">Dar premio</span></button>';}).join("")+"</div></section>":"")
    +'<section class="card"><h2>Lo que se regala</h2><p>'+esc(S.premio)+" al llegar a "+TOTAL+" sellos.</p></section>"+(instalada()?"":'<button class="txt" style="text-align:center" data-a="instalar:empleados">Instalar en este móvil</button>');
  else if(tab.e==="clientes")h='<section class="card">'+campo("buscar","Busca al cliente por su nombre o email","search",'autocomplete="off" value="'+esc(buscar)+'"')+'<div class="lista" id="lista">'+listaCli("ficha")+"</div></section>";
  else h='<section class="card">'+mov(M.slice(0,30),"Aquí verás los sellos que vayas poniendo.")+"</section>";
  return cab("emp","Dayrona Empleados",{inicio:"Hola, "+esc(e.nombre),clientes:"Poner un sello",mios:"Mis sellos"}[tab.e],sal)+'<main class="main">'+h+"</main>"+menu("e",[["inicio","Inicio"],["clientes","Poner sello"],["mios","Mis sellos"]]);}
function listaCli(acc){var q=sinTildes(buscar.trim()),l=Object.values(S.clientes).filter(function(c){return !q||sinTildes(c.nombre).indexOf(q)>=0||c.email.indexOf(q)>=0;}).sort(function(a,b){return a.nombre.localeCompare(b.nombre,"es");});
  return l.slice(0,30).map(function(c){return '<button class="row" data-a="'+acc+":"+esc(c.id)+'"><span><b>'+esc(c.nombre)+'</b><br><span class="muted">'+esc(tapar(c.email))+'</span></span><span class="num">'+c.sellos.length+"/"+TOTAL+"</span></button>";}).join("")||'<p class="muted">Ningún cliente coincide. Comprueba que se ha hecho socio.</p>';}

/* ----- Rocío ----- */
function vRocio(){
  var A="Zona de Rocío";
  if(!S.rocio)return cab("roc",A,"Crea tu código")+'<main class="main">'+form("roc-crear","<p>Solo tú vas a entrar aquí. Elige un código que nadie más sepa; podrás cambiarlo cuando quieras.</p>"+codigo("n1","Tu código",10,"De 6 a 10 números. No valen los fáciles, como 123456.")+codigo("n2","Repítelo",10)+VER,"Crear mi código")+"</main>";
  if(!esRocio())return cab("roc",A,olvido?"Recuperar el acceso":"Escribe tu código")+'<main class="main">'+(olvido
    ?form("roc-rec",campo("rec","Código de recuperación","text",'autocomplete="off" autocapitalize="characters" maxlength="14"',"El que apuntaste al empezar, con letras y números.")+codigo("n1","Tu código nuevo",10,"De 6 a 10 números.")+codigo("n2","Repítelo",10),"Cambiar y entrar"):form("roc-entrar",codigo("r-cod","Tu código",10)+VER,"Entrar"))
    +'<button class="txt" style="text-align:center" data-a="olvido">'+(olvido?"Volver":"He olvidado mi código")+"</button></main>";
  var h="",E=Object.values(S.empleados),C=Object.values(S.clientes);
  if(tab.r==="resumen"){var hoy=new Date().setHours(0,0,0,0),P=[["emp","Da de alta a tu primer empleado",E.length>0,"empleados"],["pre","Confirma el premio",S.premioOk,"ajustes"],["neg","Completa los datos del negocio",!!(S.negocio.nif&&S.negocio.domicilio&&S.negocio.email),"ajustes"]];
    if(P.some(function(p){return !p[2];}))h+='<section class="card"><h2>Para empezar</h2><ul class="hecho">'+P.map(function(p){return '<li class="'+(p[2]?"ok":"")+'"><button data-tab="r:'+p[3]+'"><i>'+(p[2]?"✓":"")+"</i><span>"+p[1]+"</span></button></li>";}).join("")+"</ul></section>";
    var v=Object.keys(S.visitas).filter(function(d){return Date.now()-new Date(d)<7*DIA;}).reduce(function(s,d){return s+S.visitas[d];},0);
    h+='<section class="card"><div class="cifras"><div><b>'+C.length+"</b><span>socios</span></div><div><b>"+S.registro.filter(function(r){return r.que==="sello"&&r.t>=hoy;}).length+"</b><span>sellos hoy</span></div><div><b>"+C.reduce(function(s,c){return s+c.premios;},0)+"</b><span>premios dados</span></div></div>"+(v?'<p class="muted" style="text-align:center">Clientes se ha abierto '+plural(v,"vez","veces")+" en 7 días.</p>":"")+'</section><section class="card"><h2>Últimos movimientos</h2><div class="lista">'+(S.registro.slice(0,25).map(function(r){return '<div><b>'+esc({sello:"Sello",premio:"Premio entregado",bloqueo:"Acceso bloqueado por fallos",deshacer:"Sello deshecho",quitar:"Sello quitado",alta:"Empleado dado de alta",codigo:"Código cambiado",baja:"Empleado quitado"}[r.que]||r.que)+"</b>"+(r.sobre?" · "+esc(r.sobre):"")+'<br><span class="muted">'+fF.format(r.t)+(r.quien?" · "+esc(r.quien):"")+"</span></div>";}).join("")||'<p class="muted">Aquí verás quién pone cada sello y cuándo.</p>')+"</div></section>";}
  else if(tab.r==="empleados")h=form("emp-alta","<h2>Dar de alta</h2>"+campo("x-nom","Nombre del empleado","text",'autocomplete="off" maxlength="30"')+'<p class="muted">Se crean dos códigos: uno para entrar, que le das tú, y otro para poner sellos, que verá dentro de su app.</p>',"Dar de alta y crear código")
    +'<section class="card"><h2>Tu equipo</h2><div class="lista">'+(E.map(function(e){return '<div><div class="row"><b>'+esc(e.nombre)+'</b><span class="chip '+(e.activo?"si":"no")+'">'+(e.activo?(e.ultimo?"Activo":"Sin estrenar"):"Desactivado")+'</span></div><p class="muted">'+(e.ultimo?"Última entrada: "+fF.format(e.ultimo):"Todavía no ha entrado")+'</p><p style="margin-top:6px">Código de sellos: <b class="num">'+esc(e.sello)+'</b></p><div style="display:flex;flex-wrap:wrap;gap:0 18px"><button class="txt" data-a="emp-sel:'+e.id+'">Cambiar código de sellos</button><button class="txt" data-a="emp-cod:'+e.id+'">Nuevo código de entrada</button><button class="txt" data-a="emp-onoff:'+e.id+'">'+(e.activo?"Desactivar":"Activar")+'</button><button class="txt" style="color:var(--mal)" data-a="emp-del:'+e.id+'">Quitar</button></div></div>';}).join("")||'<p class="muted">Aún no hay nadie. Da de alta al primero arriba.</p>')+"</div></section>";
  else if(tab.r==="clientes")h='<section class="card">'+campo("buscar","Buscar socio","search",'autocomplete="off" value="'+esc(buscar)+'"')+'<div class="lista" id="lista">'+listaCli("rcli")+"</div></section>";
  else{var N=S.negocio;h=form("premio","<h2>Premio</h2>"+campo("pr","Qué regalas con 10 sellos","text",'maxlength="60" value="'+esc(S.premio)+'"'),S.premioOk?"Guardar premio":"Confirmar premio")
    +'<section class="card cartel"><p class="marca">Dayrona</p><p style="font-weight:600;color:var(--negro)">Escanea, hazte socio y llévate:<br>'+esc(S.premio)+'</p><div class="qr" id="qrp"></div></section><p class="nota">Cartel para mesas y barra. Al escanearlo se abre Dayrona Clientes para instalarla.</p>'
    +form("roc-cambiar","<h2>Cambiar mi código</h2>"+codigo("r0","Código actual",10)+codigo("n1","Código nuevo",10,"De 6 a 10 números.")+codigo("n2","Repítelo",10)+VER,"Cambiar mi código")
    +form("negocio",'<h2>Datos del negocio</h2><p class="muted">Salen en el aviso legal y en la política de privacidad.</p>'+campo("g-tit","Titular","text",'maxlength="80" value="'+esc(N.titular)+'"')+campo("g-nif","NIF","text",'maxlength="12" value="'+esc(N.nif)+'"')+campo("g-dom","Dirección del titular","text",'maxlength="120" value="'+esc(N.domicilio)+'"')+campo("g-mail","Email de contacto","email",'maxlength="120" value="'+esc(N.email)+'"'),"Guardar datos")
    +'<section class="card"><h2>Empezar de cero</h2><p class="muted">Borra socios, empleados y códigos de este navegador.</p><button class="btn rojo" data-a="todo-cero">Borrar todo</button></section>';}
  return cab("roc",A,{resumen:"Resumen",empleados:"Empleados",clientes:"Socios",ajustes:"Ajustes"}[tab.r],'<button class="txt" data-a="salir-roc">Cerrar</button>')+'<main class="main">'+h+"</main>"+menu("r",[["resumen","Resumen"],["empleados","Empleados"],["clientes","Socios"],["ajustes","Ajustes"]]);}

/* ----- Legal ----- */
function dato(v,t){return v?esc(v):'<span class="falta">['+t+"]</span>";}
function legal(t,h){return cab("","Información legal",t,'<button class="txt" data-ir="'+antes+'">Volver</button>')+'<main class="main"><article class="card legal">'+h+"</article>"+pie()+"</main>";}
function quien(){var N=S.negocio;return "<ul><li>Titular: "+dato(N.titular,"nombre")+"</li><li>NIF: "+dato(N.nif,"pendiente de Rocío")+"</li><li>Dirección: "+dato(N.domicilio,"pendiente de Rocío")+"</li><li>Email: "+dato(N.email,"email")+"</li><li>Teléfono: 968 448 596</li></ul>";}
function vAviso(){return legal("Aviso legal","<h3>Quién está detrás</h3>"+quien()+"<h3>Qué es esta aplicación</h3><p>Es la tarjeta de sellos de la Pizzería Hamburguesería Dayrona. Apuntarse es gratis.</p><h3>Cómo funciona</h3><ul><li>Se da un sello por pedido y lo pone el personal.</li><li>Con 10 sellos recibes el premio que se ve en tu tarjeta, y la cuenta vuelve a cero.</li><li>Los sellos no se cambian por dinero ni se pasan a otra persona.</li><li>Si se detecta un uso fraudulento, Dayrona puede anular los sellos afectados.</li></ul>");}
function vPriv(){return legal("Política de privacidad","<h3>Responsable de tus datos</h3>"+quien()+'<h3>Qué guardamos</h3><ul><li>Tu nombre y tu email.</li><li>Tu contraseña, protegida de forma que nadie puede leerla.</li><li>Tus sellos y premios: cuándo se dieron y quién los puso.</li></ul><h3>Para qué</h3><p>Para llevar tu tarjeta de sellos, darte el premio y evitar trampas. No te enviamos publicidad.</p><h3>Por qué podemos hacerlo</h3><p>Porque hace falta para darte el servicio que pides al hacerte socio (artículo 6.1.b del RGPD). Evitar trampas responde a nuestro interés legítimo (artículo 6.1.f).</p><h3>Cuánto tiempo</h3><p>Mientras seas socio. Si borras tu cuenta, se borran tus datos, salvo los que la ley obligue a conservar.</p><h3>Quién más los ve</h3><p>El personal autorizado de Dayrona y la empresa que aloja la aplicación: '+dato(S.negocio.servidor,"proveedor y país, por decidir")+'. No los vendemos.</p><h3>Edad mínima</h3><p>16 años.</p><h3>Tus derechos</h3><p>Puedes pedir ver, corregir, borrar o llevarte tus datos, limitar su uso u oponerte, escribiendo a '+dato(S.negocio.email,"email")+'. También puedes borrar tu cuenta desde «Mi cuenta». Si no quedas conforme, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>');}
function vCook(){return legal("Política de cookies",'<p>Usamos cookies y almacenamiento del navegador, que hace lo mismo. Tú eliges las que no son necesarias.</p><div class="tw"><table><tr><th>Tipo</th><th>Para qué</th><th>Duración</th></tr><tr><td>Necesarias</td><td>Mantener tu sesión, tu tarjeta, los bloqueos de seguridad y tu elección de cookies</td><td>Hasta que cierras sesión o borras los datos</td></tr><tr><td>Preferencias</td><td>Recordar tu email para la próxima vez</td><td>Hasta que las rechaces</td></tr><tr><td>Estadísticas</td><td>Contar cuántas veces se abre la app, sin saber quién eres</td><td>Hasta que las rechaces</td></tr></table></div><p>Todas son propias. No hay cookies de publicidad. </p><button class="btn" data-a="cookies-conf">Cambiar mi elección</button>');}

/* ===== Capas: ventanas y cookies ===== */
var modalOn=false,volverA=null,alCerrar=null;
function capaCookies(){$("capas").innerHTML=S.cookies||vista==="cookies"?"":'<section class="cookies" aria-label="Cookies"><div><h3>Utilizamos cookies</h3><p>Las necesarias hacen que la app funcione. Con tu permiso, usamos otras para recordar tu email y contar visitas. <a href="#cookies">Más información</a></p><div class="tres"><button class="btn" data-a="ck-si">Aceptar</button><button class="btn" data-a="ck-no">Rechazar</button><button class="btn linea" data-a="cookies-conf">Configurar</button></div></div></section>';}
function abrir(h,fin){volverA=document.activeElement;alCerrar=fin||null;modalOn=true;$("capas").innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="hoja">'+h+"</div></div>";$("app").inert=true;var f=$("capas").querySelector("input,button");if(f)f.focus();}
function cerrar(){if(!modalOn)return;modalOn=false;$("app").inert=false;$("capas").innerHTML="";capaCookies();if(volverA&&document.contains(volverA))volverA.focus();var f=alCerrar;alCerrar=null;if(f)f();}
document.addEventListener("keydown",function(e){if(e.key==="Escape")cerrar();});
var siHace=null;
function preguntar(t,p,b,fn,rojo){abrir('<h2 id="mt">'+t+"</h2><p>"+p+'</p><button class="btn '+(rojo?"rojo":"")+'" data-a="si">'+b+'</button><button class="btn linea" data-a="cerrar">Cancelar</button>');siHace=fn;}
function mostrarClave(t,p,c,larga,fin){abrir('<h2 id="mt">'+t+"</h2><p>"+p+'</p><div class="clave '+(larga?"l":"")+'">'+c+'</div><button class="btn" data-a="cerrar">Ya lo he apuntado</button>',fin);}
function esAndroid(){return /android/i.test(navigator.userAgent);}
var pwa=null,verOtro=false;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();pwa=e;});
window.addEventListener("appinstalled",function(){pwa=null;S.instVisto[APP==="empleados"?"e":"c"]=1;empInst=false;guardar();cerrar();pintar();aviso("Instalada. Ábrela desde el icono de tu pantalla de inicio.");});
function pasos(app){var an=esAndroid()!==verOtro,nom=app==="clientes"?"Dayrona Clientes":"Dayrona Empleados",fin="<li>Toca "+(an?"el menú <b>⋮</b>, arriba a la derecha":"<b>Compartir</b> (el cuadrado con la flecha)")+".</li><li>Elige <b>"+(an?(WEB?"Instalar aplicación":"Añadir a pantalla de inicio"):"Añadir a pantalla de inicio")+"</b> y confirma.</li>";
  return '<ol class="pasos">'+(WEB?"":'<li>Copia el enlace y pégalo en <b>'+(an?"Chrome":"Safari")+'</b>.<div class="enlace" style="margin-top:6px"><input readonly aria-label="Enlace de '+nom+'" value="'+enlaceApp(app)+'"><button class="btn" type="button" data-a="copiar">Copiar</button></div></li>')+fin+'<li>Ábrela desde su icono y entra.</li></ol>'+(WEB?'<p class="muted">¿No te sale? Abre esta página en '+(an?"Chrome":"Safari")+", no desde Instagram o WhatsApp.</p>":'<p class="muted">En esta versión de prueba el enlace solo abre con tu cuenta de Claude.</p>')+'<button class="txt" type="button" data-a="otro:'+app+'">'+(an?"Tengo iPhone":"Tengo Android")+"</button>";}

/* ===== Acciones ===== */
function pedirCodigo(que){var e=empleado(),c=S.clientes[fichaId];if(!e||!c)return pintar();
  abrir('<h2 id="mt">'+(que==="sello"?"Poner un sello a ":"Dar el premio a ")+esc(c.nombre)+"</h2>"+form("sellar:"+que,codigo("k","Tu código de sellos",4,"Son 4 números. Lo tienes en Inicio."),que==="sello"?"Poner sello":"Dar premio","")+'<button class="btn linea" data-a="cerrar">Cancelar</button>');}
function hacer(que){var e=empleado(),c=S.clientes[fichaId];if(!e||!c){cerrar();return pintar();}
  if(que==="premio"){if(c.sellos.length<TOTAL)return;c.sellos=[];c.premios++;apuntar("premio",e.nombre,c.nombre);aviso("Premio entregado. La tarjeta vuelve a cero.");}
  else{if(c.sellos.length>=TOTAL)return;c.sellos.push(Date.now());nuevoSello=c.sellos.length-1;apuntar("sello",e.nombre,c.nombre);aviso("Sello puesto: "+c.sellos.length+" de "+TOTAL);}
  S.registro[0].cid=c.id;guardar();cerrar();pintar();}
async function ponerCodigoEmp(e){var c,h;do{c=nuevoCodigo(6);h=await derivar(c,S.salEmp);}while(Object.values(S.empleados).some(function(x){return x.h===h;}));e.h=h;e.v=(e.v||0)+1;return c;}
function errCodigo(a,b,min,max){if(!new RegExp("^\\d{"+min+","+max+"}$").test(a))return "Tiene que tener de "+min+" a "+max+" números.";if(codigoFacil(a))return "Ese código es muy fácil de adivinar. Elige otro.";if(b!=null&&a!==b)return "Los dos códigos no coinciden.";return "";}
async function fijarRocio(c){S.rocio=await guardarClave(c);var r=nuevaRecuperacion();S.recuperar=await guardarClave(r.replace(/-/g,""));acierto("roc");rocioT=Date.now();olvido=false;apuntar("codigo","Rocío","zona de Rocío");guardar();pintar();mostrarClave("Apunta tu código de recuperación","Si olvidas tu código, es la única forma de volver a entrar. No se vuelve a mostrar.",r,true);}
function v(id){return $(id).value;}
var F={
 alta:async function(){var n=v("a-nom").trim(),m=v("a-mail").trim().toLowerCase(),p=v("a-pw");
  if(!n)return "Escribe tu nombre.";if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m))return "Revisa el email, parece incompleto.";if(p.length<8)return "La contraseña necesita al menos 8 caracteres.";if(sinTildes(p)===m||/^(.)\1+$/.test(p)||/^(12345678|contrasena|password)/.test(sinTildes(p)))return "Esa contraseña es muy fácil de adivinar. Elige otra.";
  if(!$("a-ok").checked)return "Marca la casilla para confirmar tu edad y la política de privacidad.";if(Object.values(S.clientes).some(function(c){return c.email===m;}))return "Ya hay una tarjeta con ese email. Inicia sesión.";
  var id=hex(azar(8)),k=await guardarClave(p);S.clientes[id]={id:id,nombre:n,email:m,clave:k,sellos:[],premios:0,alta:Date.now()};S.sesCli=id;if(S.cookies&&S.cookies.pref)S.emailRec=m;registro=false;tab.c="tarjeta";guardar();pintar();aviso("Tu tarjeta está lista");},
 entrar:async function(){var m=v("e-mail").trim().toLowerCase(),p=v("e-pw"),b=bloqueo("cli");if(b)return textoBloqueo(b);if(!m||!p)return "Escribe tu email y tu contraseña.";
  var c=Object.values(S.clientes).find(function(c){return c.email===m;}),ok=await esClave(p,c&&c.clave||{s:"x",h:""});if(!ok)return fallo("cli","El email o la contraseña no son correctos.","Clientes");
  acierto("cli");S.sesCli=c.id;if(S.cookies&&S.cookies.pref)S.emailRec=m;tab.c="tarjeta";guardar();pintar();},
 pw:async function(){var c=S.clientes[S.sesCli],b=bloqueo("cli");if(b)return textoBloqueo(b);if(!await esClave(v("w0"),c.clave))return fallo("cli","La contraseña actual no es correcta.","Clientes");if(v("w1").length<8)return "La nueva necesita al menos 8 caracteres.";c.clave=await guardarClave(v("w1"));acierto("cli");guardar();cerrar();aviso("Contraseña cambiada");},
 emp:async function(){var b=bloqueo("emp"),c=v("p-cod");if(b)return textoBloqueo(b);if(!/^\d{6}$/.test(c))return "El código tiene 6 números.";
  var h=await derivar(c,S.salEmp),e=Object.values(S.empleados).find(function(x){return x.h===h;});if(!e)return fallo("emp","Ese código no es correcto. Pídeselo a Rocío.","Empleados");if(!e.activo)return "Tu acceso está desactivado. Habla con Rocío.";
  acierto("emp");empInst=!S.instVisto.e;e.ultimo=Date.now();S.sesEmp={id:e.id,v:e.v,t:Date.now()};fichaId=null;tab.e="inicio";verSello=false;guardar();pintar();},
 sellar:async function(que){var e=empleado(),b=bloqueo("sel");if(b)return textoBloqueo(b);if(!e){cerrar();return void pintar();}if(v("k")!==e.sello)return fallo("sel","Ese no es tu código de sellos.","Sellos de "+e.nombre);acierto("sel");hacer(que);},
 "roc-crear":async function(){if(S.rocio)return void pintar();var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;await fijarRocio(v("n1"));},
 "roc-entrar":async function(){var b=bloqueo("roc");if(b)return textoBloqueo(b);if(!await esClave(v("r-cod"),S.rocio))return fallo("roc","Ese código no es correcto.","Zona de Rocío");acierto("roc");rocioT=Date.now();tab.r="resumen";guardar();pintar();},
 "roc-rec":async function(){var b=bloqueo("roc");if(b)return textoBloqueo(b);var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;if(!await esClave(v("rec").toUpperCase().replace(/[^A-Z0-9]/g,""),S.recuperar))return fallo("roc","El código de recuperación no es correcto.","Zona de Rocío");await fijarRocio(v("n1"));},
 "roc-cambiar":async function(){if(!esRocio())return void pintar();var b=bloqueo("roc");if(b)return textoBloqueo(b);var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;if(!await esClave(v("r0"),S.rocio))return fallo("roc","Tu código actual no es correcto.","Zona de Rocío");await fijarRocio(v("n1"));},
 "emp-alta":async function(){if(!esRocio())return void pintar();var n=v("x-nom").trim();if(!n)return "Escribe el nombre del empleado.";if(Object.values(S.empleados).some(function(e){return sinTildes(e.nombre)===sinTildes(n);}))return "Ya hay alguien con ese nombre. Añade el apellido.";
  var e={id:hex(azar(6)),nombre:n,activo:true,ultimo:0,sello:nuevoCodSello()},c=await ponerCodigoEmp(e);S.empleados[e.id]=e;apuntar("alta","Rocío",n);guardar();pintar();mostrarClave("Código de entrada de "+esc(n),"Dáselo solo a esta persona: con él entra en Dayrona Empleados. No se vuelve a mostrar; si lo pierde, le creas otro.",c);},
 premio:async function(){if(!esRocio())return void pintar();if(!v("pr").trim())return "Escribe el premio.";S.premio=v("pr").trim();S.premioOk=true;guardar();pintar();aviso("Premio guardado");},
 negocio:async function(){if(!esRocio())return void pintar();var N=S.negocio;N.titular=v("g-tit").trim();N.nif=v("g-nif").trim().toUpperCase();N.domicilio=v("g-dom").trim();N.email=v("g-mail").trim();guardar();pintar();aviso("Datos guardados");}
};
document.addEventListener("submit",async function(ev){ev.preventDefault();var f=ev.target,k=(f.dataset.f||"").split(":"),b=f.querySelector(".btn:not([type=button])"),er=f.querySelector(".err");if(!F[k[0]]||b.disabled)return;b.disabled=true;er.textContent="";
  try{var m=await F[k[0]](k[1]);if(m){er.textContent=m;f.querySelectorAll("input.cod").forEach(function(i){i.value="";});}}catch(x){er.textContent="No se ha podido completar. Inténtalo otra vez.";}b.disabled=false;});
function conRocio(fn){return function(x){if(!esRocio())return pintar();fn(x);};}
function elegirCookies(p,s){S.cookies={pref:p,est:s,t:Date.now()};if(!p)S.emailRec="";if(!s)S.visitas={};guardar();if(modalOn)cerrar();else capaCookies();}
var A={
 ver:function(_,b){var f=b.closest("form"),on=b.dataset.on!=="1";b.dataset.on=on?"1":"";b.textContent=on?"Ocultar lo que escribo":"Mostrar lo que escribo";f.querySelectorAll(on?"input[type=password]":"input[data-p]").forEach(function(i){i.type=on?"text":"password";if(on)i.dataset.p="1";});},
 cerrar:function(){cerrar();},si:function(){var f=siHace;siHace=null;cerrar();if(f)f();},
 registro:function(){registro=!registro;pintar();window.scrollTo(0,0);},olvido:function(){olvido=!olvido;pintar();},
 olvide:function(){abrir('<h2 id="mt">Recuperar la contraseña</h2><p>En la versión final recibirás un email para crear una nueva. En este prototipo todavía no se envían emails.</p><button class="btn" data-a="cerrar">Entendido</button>');},
 "cambiar-pw":function(){abrir('<h2 id="mt">Cambiar contraseña</h2>'+form("pw",campo("w0","Contraseña actual","password",'autocomplete="current-password"')+campo("w1","Contraseña nueva","password",'autocomplete="new-password"',"Mínimo 8 caracteres.")+VER,"Cambiar","")+'<button class="btn linea" data-a="cerrar">Cancelar</button>');},
 "salir-cli":function(){S.sesCli=null;guardar();pintar();},
 "borrar-cli":function(){preguntar("¿Borrar tu cuenta?","Se borran tus datos, tus sellos y tus premios. No se puede deshacer.","Borrar mi cuenta",function(){var id=S.sesCli;delete S.clientes[id];S.registro=S.registro.filter(function(r){return r.cid!==id;});S.sesCli=null;S.emailRec="";guardar();pintar();aviso("Cuenta borrada");},true);},
 "salir-emp":function(){S.sesEmp=null;verSello=false;fichaId=null;guardar();pintar();},"salir-roc":function(){rocioT=0;pintar();},
 ficha:function(id){fichaId=id||null;buscar="";pintar();window.scrollTo(0,0);},
 pedir:function(que){var c=S.clientes[fichaId],u=c&&c.sellos[c.sellos.length-1];if(que==="sello"&&u&&Date.now()-u<60*MIN)return preguntar("Ya tiene un sello reciente","Se le puso hace "+plural(Math.max(1,Math.round((Date.now()-u)/MIN)),"minuto","minutos")+". ¿Es otro pedido?","Sí, es otro pedido",function(){pedirCodigo(que);});pedirCodigo(que);},
 deshacer:function(){var e=empleado(),c=S.clientes[fichaId],u=S.registro[0];if(!e||!c||!u||u.que!=="sello"||u.cid!==c.id||u.quien!==e.nombre||Date.now()-u.t>2*MIN)return pintar();c.sellos.pop();u.que="deshacer";guardar();pintar();aviso("Sello deshecho");},
 "emp-cod":conRocio(function(id){var e=S.empleados[id];preguntar("¿Crear un código nuevo para "+esc(e.nombre)+"?","El código que tiene ahora dejará de funcionar.","Crear código nuevo",async function(){var c=await ponerCodigoEmp(e);apuntar("codigo","Rocío",e.nombre);guardar();pintar();mostrarClave("Código nuevo de "+esc(e.nombre),"Dáselo solo a esta persona. No se vuelve a mostrar.",c);});}),
 "emp-sel":conRocio(function(id){var e=S.empleados[id];preguntar("¿Cambiar el código de sellos de "+esc(e.nombre)+"?","El de ahora dejará de servir. El nuevo le saldrá en su app.","Cambiar código",function(){e.sello=nuevoCodSello();apuntar("codigo","Rocío","sellos de "+e.nombre);guardar();pintar();aviso("Código de sellos cambiado");});}),
 "ver-sello":function(){verSello=!verSello;pintar();},
 "emp-onoff":conRocio(function(id){var e=S.empleados[id];e.activo=!e.activo;guardar();pintar();aviso(e.nombre+(e.activo?" puede entrar otra vez":" ya no puede entrar"));}),
 "emp-del":conRocio(function(id){var e=S.empleados[id];preguntar("¿Quitar a "+esc(e.nombre)+"?","No podrá volver a entrar. Los sellos que puso se conservan.","Quitar",function(){delete S.empleados[id];apuntar("baja","Rocío",e.nombre);guardar();pintar();},true);}),
 rcli:conRocio(function(id){var c=S.clientes[id];abrir('<h2 id="mt">'+esc(c.nombre)+'</h2><p class="muted" style="overflow-wrap:anywhere">'+esc(c.email)+"</p><p>"+plural(c.sellos.length,"sello","sellos")+" · "+plural(c.premios,"premio","premios")+"</p>"+(c.sellos.length?'<button class="btn linea" data-a="rquitar:'+id+'">Quitar un sello</button>':"")+'<button class="btn rojo" data-a="rborrar:'+id+'">Borrar socio</button><button class="btn" data-a="cerrar">Cerrar</button>');}),
 rquitar:conRocio(function(id){var c=S.clientes[id];c.sellos.pop();apuntar("quitar","Rocío",c.nombre);S.registro[0].cid=id;guardar();cerrar();pintar();aviso("Sello quitado");}),
 rborrar:conRocio(function(id){var c=S.clientes[id];cerrar();preguntar("¿Borrar a "+esc(c.nombre)+"?","Se borran sus datos y sus sellos. No se puede deshacer.","Borrar socio",function(){delete S.clientes[id];S.registro=S.registro.filter(function(r){return r.cid!==id;});if(S.sesCli===id)S.sesCli=null;guardar();pintar();},true);}),
 "todo-cero":conRocio(function(){preguntar("¿Borrar todo?","Se borran socios, empleados, códigos y ajustes de este navegador. No se puede deshacer.","Borrar todo",function(){S=inicial();rocioT=0;tab.r="resumen";guardar();if(APP)pintar();else ir("inicio");},true);}),
 instalar:async function(app){if(pwa){var p=pwa;pwa=null;p.prompt();return;}abrir('<h2 id="mt">Instalar en tu móvil</h2>'+pasos(app)+'<button class="btn linea" data-a="cerrar">Cerrar</button>');},
 otro:function(app){verOtro=!verOtro;A.instalar(app);},
 "inst-no":function(k){S.instVisto[k]=1;guardar();pintar();},"inst-fin":function(){S.instVisto.e=1;empInst=false;guardar();pintar();},
 copiar:function(_,b){var i=b.parentNode.querySelector("input");function no(){i.focus();i.select();aviso("Mantén pulsado el enlace y elige Copiar",true);}try{navigator.clipboard.writeText(i.value).then(function(){aviso("Enlace copiado");},no);}catch(e){no();}},
 "ck-si":function(){elegirCookies(true,true);},"ck-no":function(){elegirCookies(false,false);},"ck-guardar":function(){elegirCookies($("ck1").checked,$("ck2").checked);},
 "cookies-conf":function(){var c=S.cookies||{};abrir('<h2 id="mt">Configurar cookies</h2><label class="casilla"><input type="checkbox" checked disabled><span><b>Necesarias</b><br>Sesión, tarjeta y seguridad. Siempre activas.</span></label><label class="casilla"><input type="checkbox" id="ck1" '+(c.pref?"checked":"")+'><span><b>Preferencias</b><br>Recordar tu email al iniciar sesión.</span></label><label class="casilla"><input type="checkbox" id="ck2" '+(c.est?"checked":"")+'><span><b>Estadísticas</b><br>Contar visitas, sin saber quién eres.</span></label><button class="btn" data-a="ck-guardar">Guardar mi elección</button><button class="btn linea" data-a="ck-no">Rechazar todas</button>');}
};
document.addEventListener("click",function(e){
  var t=e.target.closest("[data-ir],[data-tab],[data-a]");if(!t)return;
  if(t.dataset.ir)return ir(t.dataset.ir);
  if(t.dataset.tab){var p=t.dataset.tab.split(":");tab[p[0]]=p[1];buscar="";pintar();return window.scrollTo(0,0);}
  var i=t.dataset.a.indexOf(":"),k=i<0?t.dataset.a:t.dataset.a.slice(0,i);if(A[k])A[k](i<0?"":t.dataset.a.slice(i+1),t);
});
document.addEventListener("input",function(e){if(e.target.id==="buscar"){buscar=e.target.value;$("lista").innerHTML=listaCli(vista==="rocio"?"rcli":"ficha");}});
ruta();
})();

if('serviceWorker' in navigator)navigator.serviceWorker.register(document.documentElement.dataset.app?'../sw.js':'sw.js').catch(function(){});
