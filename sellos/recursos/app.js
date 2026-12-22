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
function nuevaRecuperacion(){var L="ABCDEFGHJKMNPQRSTUVWXYZ23456789",r="";for(var i=0;i<12;i++){if(i&&i%4===0)r+="-";r+=L[numAzar(L.length)];}return r;}

/* ===== Datos (prototipo: solo en este navegador) ===== */
var KEY="dayrona-v4",TOTAL=10,MIN=60000,DIA=86400000,INACT_ROC=5*MIN;
var WEB=!!window.DAYRONA_WEB,APP=document.documentElement.dataset.app||"";
function enlaceApp(a){return WEB?new URL("../"+a+"/",APP?location.href:new URL("x/",location.href)).href:"https://claude.ai/artifact/BRmjSwNzc124cnX1CYHeUW#"+a;}
function instalada(){return matchMedia("(display-mode:standalone)").matches||navigator.standalone===true;}
function inicial(){var n=Date.now();return{
  rocio:null,recuperar:null,
  premio:"",
  negocio:{titular:"",nif:"",domicilio:"",email:"",servidor:""},
  codSellos:null,codN:0,espera:0,clientes:{},
  registro:[],fallos:{},cookies:null,visitas:{},emailRec:"",sesCli:null,instVisto:{}};}
var S=inicial();
function leer(){try{var p=JSON.parse(localStorage.getItem(KEY)||"null");if(p&&p.clientes&&"codN" in p)S=p;}catch(e){}}
function guardar(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
leer();
try{localStorage.removeItem("dayrona-apps-v1");localStorage.removeItem("dayrona-sellos-v1");localStorage.removeItem("dayrona-v2");localStorage.removeItem("dayrona-v3");}catch(e){}
/* Si está abierta en dos pestañas, las dos trabajan con los mismos datos */
window.addEventListener("storage",function(e){if(e.key===KEY){leer();if(!modalOn)pintar();}});

/* ===== Utilidades ===== */
function elPremio(){return S.premio?esc(S.premio):"premio por decidir";}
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
 tarjeta:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 12V3M12 12l7.800 4.500M12 12l-7.800 4.500"/></svg>',
 carta:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3zM9 8h6M9 12h6"/></svg>',
 local:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.300 7-11.500a7 7 0 0 0-14 0C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>',
 cuenta:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6"/></svg>',
 resumen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>',
 ajustes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/></svg>',
 llave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/></svg>'};
/* Dibujo de fondo propio: porciones, tomates, champiñones y hojas */
var DECO=(function(){var f=['<path d="M0 16-12-9c7-6 17-6 24 0z"/><circle cx="-3" cy="-3" r="2"/><circle cx="4" cy="0" r="2"/>','<circle r="11"/><circle r="7"/><path d="M0-7V7M-7 0H7"/>','<path d="M-11 0a11 9 0 0 1 22 0zM-4 0v9h8V0"/>','<path d="M-12 8C-10-8 6-12 12-10 12 2 2 12-12 8zM-9 6 8-7"/>'],o="";
 for(var i=0;i<44;i++){var c=i%11,r=Math.floor(i/11);o+='<g transform="translate('+(30+c*62+(r%2)*30)+" "+(24+r*58)+") rotate("+(i*47%360)+')">'+f[(i*3+r)%4]+"</g>";}
 return '<svg class="deco" viewBox="0 0 680 220" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round">'+o+"</g></svg>";})();
/* La pizza se dibuja entera una sola vez y se enseñan solo las porciones ganadas */
var nPizza=0,PIZZA=(function(){
  var sem=7;function az(){sem=(sem*16807)%2147483647;return sem/2147483647;}function xy(R,g){var a=g*Math.PI/180;return[150+R*Math.cos(a),150+R*Math.sin(a)];}function f(x){return x.toFixed(1);}
  function borde(R,w,p){var o="";for(var i=0;i<72;i++){var q=xy(R+w*Math.sin(i*1.700+p)+w*.7*Math.sin(i*.61+p*2),i*5);o+=(i?"L":"M")+f(q[0])+" "+f(q[1]);}return o+"Z";}
  var o='<path d="'+borde(137,1.600,1)+'" fill="url(#mG)"/>';
  for(var i=0;i<46;i++){var q=xy(127+az()*7,az()*360);o+='<ellipse cx="'+f(q[0])+'" cy="'+f(q[1])+'" rx="'+f(2+az()*6)+'" ry="'+f(1.500+az()*3)+'" transform="rotate('+f(az()*180)+" "+f(q[0])+" "+f(q[1])+')" fill="'+(i%3?"#8a4a1c":"#ffe0a0")+'" opacity="'+(i%3?.28:.5)+'"/>';}
  o+='<path d="'+borde(119,1.800,2.300)+'" fill="#b53a1e"/><path d="'+borde(114.500,2.600,4)+'" fill="url(#mQ)"/>';
  for(i=0;i<80;i++){q=xy(Math.sqrt(az())*108,az()*360);o+='<ellipse cx="'+f(q[0])+'" cy="'+f(q[1])+'" rx="'+f(4+az()*11)+'" ry="'+f(3+az()*6)+'" transform="rotate('+f(az()*180)+" "+f(q[0])+" "+f(q[1])+')" fill="'+["#fff3c4","#ffe79a","#e9a534","#d98a2b"][i%4]+'" opacity="'+[.6,.55,.38,.25][i%4]+'"/>';}
  for(var k=1;k<44;k++){var g=k*137.508,R=Math.sqrt((k+.4)/45)*106,p=xy(R,g),x=f(p[0]),y=f(p[1]),t=k%7,rot=f(az()*360);
    if(t===0||t===2||t===5){o+='<circle cx="'+x+'" cy="'+f(p[1]+1.500)+'" r="12.500" fill="#7a3a12" opacity=".35"/><circle cx="'+x+'" cy="'+y+'" r="12" fill="#c1402a"/><circle cx="'+x+'" cy="'+y+'" r="11.200" fill="none" stroke="#8e2816" stroke-width="1.600"/><path d="M'+f(p[0]-7)+" "+f(p[1]-4)+"a8 8 0 0 1 8-4.500"+'" fill="none" stroke="#f08a6c" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>';
      for(var m=0;m<5;m++)o+='<circle cx="'+f(p[0]+(az()-.5)*13)+'" cy="'+f(p[1]+(az()-.5)*13)+'" r="1.100" fill="#e8795c"/>';}
    else if(t===1||t===4)o+='<g transform="translate('+x+" "+y+") rotate("+rot+')"><path d="M-10 1C-7-7 5-8 11-1 5 6-6 7-10 1z" fill="#2f7a37"/><path d="M-9 1C-6-6 4-7 10-1 3-2-3-1-9 1z" fill="#56a04a"/><path d="M-9 1 9-1" stroke="#1f5a28" stroke-width=".9"/></g>';
    else if(t===3)o+='<g transform="translate('+x+" "+y+") rotate("+rot+')"><circle r="5.600" fill="#2c2a26"/><circle r="2.300" fill="#e9b04a"/><path d="M-3.600-2.600a4.500 4.500 0 0 1 3.600-1.900" stroke="#7b776d" fill="none" stroke-width="1.100" stroke-linecap="round"/></g>';
    else o+='<g transform="translate('+x+" "+y+") rotate("+rot+')"><path d="M-9 1C-9-9 9-9 9 1 7 3 4 2 3 2l1 7q-4 2-8 0l1-7c-1 0-4 1-6-1z" fill="#f4e3c3" stroke="#b08a57" stroke-width="1.200" stroke-linejoin="round"/><path d="M-5 0q5-3 10 0" stroke="#a37b4a" fill="none" stroke-width="1"/></g>';}
  return o;})();
function cuna(R,i,h){function p(g){var a=(g-90)*Math.PI/180;return (150+R*Math.cos(a)).toFixed(1)+" "+(150+R*Math.sin(a)).toFixed(1);}return "M150 150L"+p(i*36+h)+"A"+R+" "+R+" 0 0 1 "+p(i*36+36-h)+"Z";}
function pizza(n,nuevo){
  var u="p"+(++nPizza),o="",viejas="",hay=nuevo>=0&&nuevo<n,i;
  for(i=0;i<n;i++)if(!hay||i!==nuevo)viejas+=cuna(145,i,.7);
  for(i=n;i<TOTAL;i++){var a=(i*36+18-90)*Math.PI/180,x=150+96*Math.cos(a),y=150+96*Math.sin(a);
    o+='<path d="'+cuna(134,i,1.800)+'" fill="#ffffff" fill-opacity=".07" stroke="#fff" stroke-opacity=".5" stroke-width="1.500" stroke-dasharray="5 5" stroke-linejoin="round"/>'+(i===TOTAL-1?'<g transform="translate('+x.toFixed(1)+" "+y.toFixed(1)+')" fill="none" stroke="#F6C544" stroke-width="2.400" stroke-linejoin="round"><path d="M-11-3h22v13h-22zM-13-9h26v6h-26zM0-9v19M0-9C-3-17-11-15-9-9M0-9C3-17 11-15 9-9"/></g>':'<text x="'+x.toFixed(1)+'" y="'+(y+6).toFixed(1)+'" class="n">'+(i+1)+"</text>");}
  var B=PIZZA.replace(/#m([GQ])/g,"#"+u+"$1");
  return '<svg class="pizza" viewBox="0 0 300 300" role="img" aria-label="'+n+' de '+TOTAL+' porciones"><defs><radialGradient id="'+u+'G" gradientUnits="userSpaceOnUse" cx="150" cy="150" r="139"><stop offset=".83" stop-color="#c97f30"/><stop offset=".89" stop-color="#f0bf6d"/><stop offset=".95" stop-color="#dd9a43"/><stop offset="1" stop-color="#a3602a"/></radialGradient><radialGradient id="'+u+'Q" gradientUnits="userSpaceOnUse" cx="135" cy="125" r="130"><stop offset="0" stop-color="#ffdf80"/><stop offset=".7" stop-color="#f7c64c"/><stop offset="1" stop-color="#e5a030"/></radialGradient><clipPath id="'+u+'v"><path d="'+(viejas||"M0 0")+'"/></clipPath>'+(hay?'<clipPath id="'+u+'n"><path d="'+cuna(145,nuevo,.7)+'"/></clipPath>':"")+'</defs><circle cx="150" cy="150" r="148" fill="#2b2b2b"/><circle cx="150" cy="150" r="147" fill="none" stroke="#5a5a5a" stroke-width="2"/>'+o+(viejas?'<g clip-path="url(#'+u+'v)">'+B+"</g>":"")+(hay?'<g class="nuevo" style="--dx:'+(70*Math.sin((nuevo*36+18)*Math.PI/180)).toFixed(0)+"px;--dy:"+(-70*Math.cos((nuevo*36+18)*Math.PI/180)).toFixed(0)+'px"><g clip-path="url(#'+u+'n)">'+B+"</g></g>":"")+"</svg>";}
function qr(el,t){if(!el)return;el.textContent="";try{new QRCode(el,{text:t,width:360,height:360,colorDark:"#111111",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});el.removeAttribute("title");}catch(e){el.textContent="Código QR";}}

/* ===== Pantallas ===== */
var VISTAS=["inicio","clientes","rocio","privacidad","cookies","aviso-legal"],vista="inicio",antes="inicio";
var directo=!!APP||/^#(clientes|rocio)$/.test(location.hash);
var tab={c:"tarjeta",r:"resumen"},registro=false,buscar="",cat="Pizzas",nuevoSello=-1,rocioT=0,olvido=false;
function ir(v){if(WEB&&["clientes","rocio"].indexOf(v)>=0&&v!==APP){location.href=enlaceApp(v);return;}if(location.hash==="#"+v)ruta();else location.hash=v;}
function ruta(){var v=location.hash.slice(1);if(VISTAS.indexOf(v)<0||v==="inicio"||(WEB&&["clientes","rocio"].indexOf(v)>=0))v=APP||"inicio";
  if(["privacidad","cookies","aviso-legal"].indexOf(v)>=0&&["privacidad","cookies","aviso-legal"].indexOf(vista)<0)antes=vista;
  var legal=["privacidad","cookies","aviso-legal"].indexOf(v)>=0;
  if(v!==vista){if(!legal&&v!=="rocio")rocioT=0;buscar="";}
  vista=v;cerrar();
  if(v==="clientes"&&S.cookies&&S.cookies.est){var d=new Date().toISOString().slice(0,10);S.visitas[d]=(S.visitas[d]||0)+1;guardar();}
  pintar();window.scrollTo(0,0);}
window.addEventListener("hashchange",ruta);
function esRocio(){return rocioT&&Date.now()-rocioT<INACT_ROC;}
["pointerdown","keydown"].forEach(function(ev){document.addEventListener(ev,function(){if(esRocio())rocioT=Date.now();},{passive:true});});
setInterval(function(){if(rocioT&&!esRocio()){rocioT=0;if(vista==="rocio"){cerrar();pintar();aviso("Zona de Rocío cerrada por inactividad");}}},5000);

function cab(cls,app,tit,der){return '<header class="top '+cls+'">'+DECO+'<div class="in"><div class="row"><span class="marca">Dayrona</span>'+(der||(directo?"":'<button class="txt" data-ir="inicio">Volver al inicio</button>'))+'</div><p style="font-weight:500">'+app+'</p><h1>'+tit+"</h1></div></header>";}
function campo(id,lab,tipo,extra,ay){return '<div class="campo"><label for="'+id+'">'+lab+'</label><input id="'+id+'" type="'+tipo+'" '+(extra||"")+">"+(ay?'<span class="muted">'+ay+"</span>":"")+"</div>";}
function codigo(id,lab,n,ay){return campo(id,lab,"password",'class="cod" inputmode="numeric" autocomplete="off" maxlength="'+n+'" required',ay);}
var VER='<button type="button" class="txt" data-a="ver" style="padding:0">Mostrar lo que escribo</button>';
function form(id,dentro,boton,cls){return '<form class="'+(cls==null?"card":cls)+'" data-f="'+id+'" novalidate style="display:flex;flex-direction:column;gap:14px">'+dentro+'<p class="err" role="alert"></p><button class="btn">'+boton+"</button></form>";}
function pie(){return '<nav class="pie" aria-label="Información legal"><button class="txt" data-ir="aviso-legal">Aviso legal</button><button class="txt" data-ir="privacidad">Privacidad</button><button class="txt" data-ir="cookies">Cookies</button><button class="txt" data-a="cookies-conf">Configurar cookies</button></nav>';}
function menu(k,l){return '<nav class="nav" aria-label="Secciones"><div>'+l.map(function(x){return '<button data-tab="'+k+":"+x[0]+'" aria-current="'+(tab[k]===x[0])+'">'+I[x[2]]+"<span>"+x[1]+"</span></button>";}).join("")+"</div></nav>";}

function pintar(){
  var foco=document.activeElement&&document.activeElement.id,h={inicio:vInicio,clientes:vClientes,rocio:vRocio,privacidad:vPriv,cookies:vCook,"aviso-legal":vAviso}[vista]();
  $("app").innerHTML=h;
  if(foco==="buscar"&&$("buscar")){$("buscar").focus();$("buscar").setSelectionRange(buscar.length,buscar.length);}
  if($("qrp"))qr($("qrp"),enlaceApp("clientes"));
  nuevoSello=-1;if(!modalOn)capaCookies();
}
function vInicio(){return '<header class="top home">'+DECO+'<div class="in"><h1 class="marca">Dayrona</h1><p>Diez pedidos, un premio.<br>Pizzería en Águilas desde 1992.</p></div></header><main class="main">'
  +'<button class="puerta" data-ir="clientes"><span class="ic">'+I.pizza+'</span><span><b>Mi tarjeta Dayrona</b><span>Tus sellos, la carta y el local</span></span></button>'
  +'<button class="puerta" data-ir="rocio"><span class="ic b">'+I.llave+'</span><span><b>Zona de Rocío</b><span>Código de sellos, premio y socios</span></span></button>'
  +pie()+'<p class="nota">Versión de prueba. Los datos se guardan solo en este móvil.</p></main>';}

/* ----- Instalar ----- */
function vInstalar(){return '<header class="top tienda">'+DECO+'<div class="in">'+(directo?"":'<button class="txt" data-ir="inicio">Volver al inicio</button>')+'<div class="hero">'+pizza(TOTAL)+'</div><h1>Dayrona</h1><p>Tu tarjeta de sellos, siempre en el móvil</p></div></header><main class="main"><section class="card"><button class="btn gordo" data-a="instalar:clientes">Instalar en mi móvil</button><button class="btn linea" data-a="inst-no:c">Seguir sin instalar</button></section><section class="card"><ul class="ventajas"><li>Cada pedido suma una porción</li><li>Con 10 porciones, te llevas un premio</li><li>La carta y el horario, siempre a mano</li></ul></section>'+pie()+"</main>";}

/* ----- Clientes ----- */
function abierto(){var p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",weekday:"short",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});return p.weekday!=="Wed"&&+p.hour>=19;}
function animo(n,f){return n===0?"Tu primera porción te espera en el próximo pedido.":f<=0?"¡Pizza completa! Pide tu premio.":n===5?"¡Ya llevas media pizza!":f===1?"¡Solo te falta una porción!":f<=3?"Ya casi está: te faltan "+f+" porciones.":"Te faltan "+f+" porciones.";}
var CARTA={"Pizzas":[["Pizza Margarita",9.0,"Tomate, Queso y orégano"],["Pizza Salami",10.0,"Tomate, Queso, Salami y orégano"],["Pizza Jamón York",10.0,"Tomate, Queso, Jamón York y orégano"],["Pizza Napolitana",11.0,"Tomate, Queso, Aceitunas, Alcaparras, Anchoas y orégano"],["Pizza Mixta",11.0,"Tomate, Queso, Salami, Jamón York y orégano"],["Pizza Sencilla",11.25,"Tomate, Queso, Cebolla, Bacon, Aceitunas y orégano"],["Pizza Pescadora",11.5,"Tomate, Queso, Atún, Cebolla, Aceitunas y orégano"],["Pizza Picante",10.5,"Tomate, Queso, Jamón York, Guindillas y orégano"],["Pizza Roquefort",11.25,"Tomate, Queso, Roquefort (Queso Azul), Cebolla y orégano"],["Pizza Tropical",11.0,"Tomate, Queso, Jamón York, Piña y orégano"],["Pizza Vegetal",11.4,"Tomate, queso, champiñones, alcachofas, maíz, aceitunas y espárragos"],["Pizza Estrella",13.0,"Tomate, queso, queso roquefort, champiñones, gambas, alcachofas, cebolla y orégano"],["Pizza Dayrona",13.0,"Tomate, queso, carne picada, bacon, alcaparras y orégano"],["Pizza Suprema",12.0,"Tomate, queso, queso roquefort, jamón serrano, cebolla y orégano"],["Pizza Serranía",11.0,"Tomate, queso, jamón serrano y orégano"],["Pizza Mimosa",12.5,"Tomate, queso, jamón york, champiñones, alcachofas, aceitunas, huevo y orégano"],["Pizza 4 Estaciones",11.9,"Tomate, queso, salami, champiñones, jamón york, aceitunas, alcaparras, anchoas y orégano"],["Pizza 4 Quesos",11.5,"Tomate , 4 quesos y orégano"],["Pizza Aguileña",9.5,"Tomate, queso, tomate natural y orégano"],["Pizza Barbacoa",13.0,"Tomate, queso, carne picada, cebolla, bacon, salsa barbacoa y orégano"],["Pizza Bucaneros",13.5,"Tomate, queso, atún, calamares, gambas, cebolla y orégano"],["Pizza Carbonara",10.0,"Nata, queso, bacon y orégano"],["Pizza Fantasía",11.8,"Tomate, queso, jamón york, alcachofas, anchoas y orégano"],["Pizza Frutos del Mar",13.0,"Tomate, queso, calamares, gambas, ajo picado y orégano"],["Pizza Mallorquina",11.3,"Tomate, queso, sobrasada de Mallorca, cebolla y orégano"],["Pizza Nórdica",13.0,"Tomate, queso, salmón ahumado, cebolla y orégano"],["Pizza Delicia",11.5,"Tomate, queso, champiñones, aceitunas, bacón y orégano"],["Pizza Burguer",11.0,"Tomate, queso, hamburguesa, huevo y orégano"],["Pizza Frankfurt",11.3,"Tomate, queso, jamón york, frankfurt, huevo y orégano"],["Pizza Explosiva",11.3,"Tomate, queso, chorizo picante, bacon, guindilla y orégano"],["Pizza Gustosa",13.8,"Tomate, queso, queso roquefort, calamares, gambas, anchoas y orégano"],["Pizza Oceánica",13.5,"Tomate, queso, atún, salmón ahumado, cebolla y orégano"],["pizza Carnavaleña",11.5,"Tomate, Nata, Queso, Champiñón, Bacon y orégano"]],"Hamburguesas":[["Hamburguesa Especial",8.5,"Mahonesa, jamón york, queso, cebolla, tomate, lechuga, zanahoria y huevo cocido"],["Hamburguesa Normal",5.0,"Cebolla, lechuga y tomate."],["Hamburguesa Picante",7.5,"Mahonesa, jamón york, queso, ajo picado, cebolla, tomate y lechuga."],["Hamburguesa Americana",7.5,"Queso, bacon y lechuga"],["Hamburguesa sola",3.0,"Pan y hamburguesa"]],"Ensaladas":[["Ensalada Mixta",8.0,"Lechuga, Cebolla, Atún, Tomate, Aceitunas, Huevo Cocido y Alcaparras"],["Ensalada Fantasía",10.0,"Lechuga, Zanahoría, Atún, Tomate, Huevo, Aceitunas, Maíz, Jamón York y Queso"],["Ensalada Primavera",10.0,"Lechuga, Zanahoria, Maiz, Jamon York y queso, TODO MEZCLADO con mahonesa, huevo cocido y aceitunas"],["Ración de Salsa Rosa",0.8,"Ración extra para tu ensalada"],["Ensalada Brotes Verdes",11.0,"Brotes verdes, tomates cherry, frutos secos, escamas de queso, queso burrata y vinagre balsámico"]],"Sándwiches":[["Sándwich Vegetal",6.0,"Mahonesa, tomate, lechuga, zanahoria y huevo cocido"],["Sándwich",3.5,"Mantequilla, jamón york y queso"],["Sándwich de Salmón",5.5,"Mantequilla, queso y salmón ahumado"],["Sándwich Dayrona",7.5,"Mahonesa, jamón york, queso, tomate, lechuga, zanahoria, huevo cocido y espárragos"],["Sándwich Mediterráneo",9.9,"Mahonesa, queso, salmón, anchoas, atún, tomate, lechuga y huevo cocido"]],"Bocadillos":[["Bocadillo de Frankfurt",4.0,"Pan y Frankfurt"],["Bocadillo de Sobrasada con Queso",5.0,"Sobrasada mallorquina y queso"],["Bocadillo Sabrosón",6.0,"Tomate restregado , aceite de ajo y jamón york"],["Bocadillo Catalán",7.0,"Tomate restregado, aceite y jamón serrano"],["Bocadillo Frankfurt Especial",7.0,"Mahonesa o tomate restregado, jamón york, queso, tomate y lechuga."],["Bocadillo Lomo Especial",8.0,"Lomo adobado, mahonesa, jamón york, queso, tomate, lechuga y espárragos"],["Bocata Estival",7.2,"Mahonesa, atún, queso, tomate, lechuga y huevo cocido."]],"Bebidas":[["Coca-Cola",1.5,""],["Coca-Cola Zero",1.5,""],["Fanta de Naranja",1.5,""],["Fanta de Limón",1.5,""],["Nestea",1.5,""],["Aquarius",1.5,""],["7up",1.5,""],["Botellín de agua (0,5 litro)",1.0,""],["Botellín de Agua con Gas",1.5,""],["Casera (0,5 litro)",1.5,""],["Botella de agua (1,5 litros)",1.75,""],["Cerveza Estrella de Levante",2.0,"Bote de cerveza Estrella de Levante"],["Cerveza Mahou sin alcohol 0'0 tostada",1.9,"Bote de cerveza Mahou sin alcohol 0'0 tostada"]],"Postres":[["Tarrito helado de café asiático",4.0,""],["Copa Brasil",2.5,""],["Copa de turrón",3.5,""]]};
var eur=new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"});
function listaCarta(){var q=sinTildes(buscar.trim()),h="";Object.keys(CARTA).forEach(function(k){if(!q&&k!==cat)return;var l=CARTA[k].filter(function(p){return !q||sinTildes(p[0]+" "+p[2]).indexOf(q)>=0;});if(!l.length)return;
  h+='<section class="card"><h2>'+k+'</h2><div class="lista">'+l.map(function(p){return '<div class="plato"><div><b>'+esc(p[0])+"</b>"+(p[2]?'<p class="muted">'+esc(p[2])+"</p>":"")+'</div><span class="num">'+eur.format(p[1])+"</span></div>";}).join("")+"</div></section>";});
  return h||'<section class="card"><p>No hay ningún plato con «'+esc(buscar)+"».</p></section>";}
function vClientes(){
  var c=S.sesCli&&S.clientes[S.sesCli];
  if(!instalada()&&!S.instVisto.c&&!c)return vInstalar();
  if(!c)return cab("","Tu tarjeta de sellos",registro?"Hazte socio":"Entra en tu tarjeta")+'<main class="main">'+(registro
    ?form("alta",campo("a-nom","Nombre","text",'autocomplete="name" maxlength="40"')+campo("a-mail","Email","email",'autocomplete="email" inputmode="email" maxlength="120"')+campo("a-pw","Crea una contraseña","password",'autocomplete="new-password" maxlength="100"',"Mínimo 8 caracteres.")+VER+'<label class="casilla"><input type="checkbox" id="a-ok"><span>Tengo 16 años o más y he leído la <a href="#privacidad">política de privacidad</a>.</span></label>',"Crear mi tarjeta")+'<button class="btn linea" data-a="registro">Ya tengo tarjeta</button>'
    :form("entrar",campo("e-mail","Email","email",'autocomplete="email" inputmode="email" value="'+esc(S.cookies&&S.cookies.pref?S.emailRec:"")+'"')+campo("e-pw","Contraseña","password",'autocomplete="current-password"')+VER,"Iniciar sesión")+'<button class="btn linea" data-a="registro">Hazte socio, es gratis</button><button class="txt" style="text-align:center" data-a="olvide">He olvidado mi contraseña</button>')+pie()+"</main>";
  var n=c.sellos.length,f=TOTAL-n,u=c.sellos[n-1],N=menu("c",[["tarjeta","Tarjeta","tarjeta"],["carta","Carta","carta"],["local","El local","local"],["cuenta","Mi cuenta","cuenta"]]),h;
  if(tab.c==="tarjeta")return '<header class="top mesa">'+DECO+'<div class="in"><div class="row"><span class="marca">Dayrona</span>'+(directo?"":'<button class="txt" data-ir="inicio">Volver al inicio</button>')+"</div><h1>Hola, "+esc(c.nombre.split(" ")[0])+'</h1><div class="hero">'+pizza(n,nuevoSello)+'</div></div></header><main class="main"><section class="card sube"><p class="cuenta">'+n+"<small> de "+TOTAL+'</small></p><p class="animo">'+animo(n,f)+"</p>"
      +(f<=0?'<button class="btn gordo" data-a="pedir:premio">Canjear mi premio</button>':'<button class="btn gordo" data-a="pedir:sello">Poner sello</button>')+'<p class="muted" style="text-align:center">Al pagar, deja tu móvil a quien te atiende.</p>'+(u&&Date.now()-u<MIN?'<button class="txt" style="text-align:center" data-a="deshacer">Deshacer el último sello</button>':"")+"</section>"
      +'<section class="vale '+(f<=0?"listo":"")+'"><span>'+(f<=0?"Tu premio está listo":"Tu premio con "+TOTAL+" sellos")+"</span><b>"+elPremio()+"</b></section>"
      +(S.instVisto.c||instalada()?"":'<section class="franja"><b>Ten tu tarjeta siempre a mano</b><div class="tres" style="grid-template-columns:1fr 1fr"><button class="btn" data-a="instalar:clientes">Instalar</button><button class="btn linea" data-a="inst-no:c">Ahora no</button></div></section>')
      +(n?'<section class="card"><h2>Tus sellos</h2><div class="lista">'+c.sellos.map(function(t,i){return '<div class="row"><span>Porción '+(i+1)+'</span><span class="muted">'+fF.format(t)+"</span></div>";}).reverse().slice(0,5).join("")+"</div></section>":"")+"</main>"+N;
  if(tab.c==="carta")h='<section class="card">'+campo("buscar","Busca un plato o un ingrediente","search",'autocomplete="off" value="'+esc(buscar)+'"')+'<div class="chips">'+Object.keys(CARTA).map(function(k){return '<button data-a="cat:'+k+'" aria-pressed="'+(k===cat)+'">'+k+'</button>';}).join("")+'</div></section><div id="lista" class="pila">'+listaCarta()+'</div><section class="card"><p><b>¿Alergias o intolerancias?</b> Pregúntanos antes de pedir: 968 448 596.</p><a class="btn" target="_blank" rel="noopener" href="https://pizzeriadayrona.com/realizar-pedido">Pedir en la web</a><p class="muted">Precios de la web de Dayrona a 20 de noviembre de 2026. Pueden haber cambiado.</p></section>';
  else if(tab.c==="local"){var a=abierto();h='<section class="card"><div class="row"><h2>Horario</h2><span class="chip '+(a?"si":"no")+'">'+(a?"Abierto ahora":"Cerrado ahora")+'</span></div><div class="lista"><div class="row"><span>De jueves a martes</span><b>19:00 – 00:00</b></div><div class="row"><span>Miércoles</span><b>Cerrado</b></div></div></section><section class="card"><h2>Dónde estamos</h2><p>Calle Alfonso Ortega Carmona, 2<br>30880 Águilas (Murcia)</p><a class="btn oscuro" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=37.407418,-1.576622">Cómo llegar</a><a class="btn" href="tel:+34968448596">Llamar al 968 448 596</a><a class="btn linea" target="_blank" rel="noopener" href="https://www.instagram.com/pizzeria_dayrona/">Instagram</a></section>';}
  else h='<section class="card"><h2>'+esc(c.nombre)+'</h2><div class="lista"><div class="row"><span>Email</span><b style="overflow-wrap:anywhere;text-align:right">'+esc(c.email)+'</b></div><div class="row"><span>Premios recibidos</span><b>'+c.premios+'</b></div></div>'+(instalada()?"":'<button class="btn" data-a="instalar:clientes">Instalar en mi móvil</button>')+'<button class="btn linea" data-a="cambiar-pw">Cambiar contraseña</button><button class="btn linea" data-a="salir-cli">Cerrar sesión</button><button class="btn rojo" data-a="borrar-cli">Borrar mi cuenta y mis datos</button></section>'+pie();
  return cab("","Dayrona",{carta:"La carta",local:"El local",cuenta:"Mi cuenta"}[tab.c])+'<main class="main">'+h+"</main>"+N;}
function listaCli(acc){var q=sinTildes(buscar.trim()),l=Object.values(S.clientes).filter(function(c){return !q||sinTildes(c.nombre).indexOf(q)>=0||c.email.indexOf(q)>=0;}).sort(function(a,b){return a.nombre.localeCompare(b.nombre,"es");});
  return l.map(function(c){return '<button class="row" data-a="'+acc+":"+esc(c.id)+'"><span><b>'+esc(c.nombre)+'</b><br><span class="muted">'+esc(tapar(c.email))+'</span></span><span class="num">'+c.sellos.length+"/"+TOTAL+"</span></button>";}).join("")||'<p class="muted">'+(q?"Ningún socio coincide.":"Todavía no hay ningún socio.")+"</p>";}

/* ----- Rocío ----- */
function barras(){var d=[],m=1,F=new Intl.DateTimeFormat("es-ES",{weekday:"short"});for(var i=6;i>=0;i--){var a=new Date();a.setHours(0,0,0,0);a.setDate(a.getDate()-i);var b=new Date(a);b.setDate(b.getDate()+1);var n=S.registro.filter(function(r){return r.que==="sello"&&r.t>=+a&&r.t<+b;}).length;m=Math.max(m,n);d.push([F.format(a),n]);}
  return '<section class="card"><h2>Sellos esta semana</h2><div class="barras">'+d.map(function(x){return "<div><b>"+x[1]+'</b><i style="height:'+Math.round(x[1]/m*84+4)+'px"></i><span>'+x[0]+"</span></div>";}).join("")+"</div></section>";}
function vRocio(){
  var A="Zona de Rocío";
  if(!S.rocio)return cab("roc",A,"Crea tu código")+'<main class="main">'+form("roc-crear","<p>Solo tú vas a entrar aquí. Elige un código que nadie más sepa; podrás cambiarlo cuando quieras.</p>"+codigo("n1","Tu código",10,"De 6 a 10 números. No valen los fáciles, como 123456.")+codigo("n2","Repítelo",10)+VER,"Crear mi código")+"</main>";
  if(!esRocio())return cab("roc",A,olvido?"Recuperar el acceso":"Escribe tu código")+'<main class="main">'+(olvido
    ?form("roc-rec",campo("rec","Código de recuperación","text",'autocomplete="off" autocapitalize="characters" maxlength="14"',"El que apuntaste al empezar, con letras y números.")+codigo("n1","Tu código nuevo",10,"De 6 a 10 números.")+codigo("n2","Repítelo",10),"Cambiar y entrar"):form("roc-entrar",codigo("r-cod","Tu código",10)+VER,"Entrar"))
    +'<button class="txt" style="text-align:center" data-a="olvido">'+(olvido?"Volver":"He olvidado mi código")+"</button></main>";
  var h="",C=Object.values(S.clientes);
  if(tab.r==="resumen"){var hoy=new Date().setHours(0,0,0,0),P=[["cod","Crea el código de sellos",!!S.codSellos,"ajustes"],["pre","Elige el premio",!!S.premio,"ajustes"],["neg","Completa los datos del negocio",!!(S.negocio.titular&&S.negocio.nif&&S.negocio.domicilio&&S.negocio.email),"ajustes"]];
    if(P.some(function(p){return !p[2];}))h+='<section class="card"><h2>Para empezar</h2><ul class="hecho">'+P.map(function(p){return '<li class="'+(p[2]?"ok":"")+'"><button data-tab="r:'+p[3]+'"><i>'+(p[2]?"✓":"")+"</i><span>"+p[1]+"</span></button></li>";}).join("")+"</ul></section>";
    var v=Object.keys(S.visitas).filter(function(d){return Date.now()-new Date(d)<7*DIA;}).reduce(function(s,d){return s+S.visitas[d];},0);
    h+='<section class="card"><div class="cifras"><div><b>'+C.length+"</b><span>socios</span></div><div><b>"+S.registro.filter(function(r){return r.que==="sello"&&r.t>=hoy;}).length+"</b><span>sellos hoy</span></div><div><b>"+C.reduce(function(s,c){return s+c.premios;},0)+"</b><span>premios dados</span></div></div>"+(v?'<p class="muted" style="text-align:center">Clientes se ha abierto '+plural(v,"vez","veces")+" en 7 días.</p>":"")+'</section>'+barras()+'<section class="card"><h2>Últimos movimientos</h2><div class="lista">'+(S.registro.slice(0,25).map(function(r){return '<div><b>'+esc({sello:"Sello",premio:"Premio entregado",bloqueo:"Acceso bloqueado por fallos",deshacer:"Sello deshecho",quitar:"Sello quitado",codigo:"Código cambiado"}[r.que]||r.que)+"</b>"+(r.sobre?" · "+esc(r.sobre):"")+'<br><span class="muted">'+fF.format(r.t)+(r.quien?" · "+esc(r.quien):"")+"</span></div>";}).join("")||'<p class="muted">Aquí verás cada sello y cada premio.</p>')+"</div></section>";}
  else if(tab.r==="clientes")h='<section class="card">'+campo("buscar","Buscar socio","search",'autocomplete="off" value="'+esc(buscar)+'"')+'<div class="lista" id="lista">'+listaCli("rcli")+"</div></section>";
  else{var N=S.negocio;h=form("cod-sellos","<h2>Código de sellos</h2><p>Dáselo solo a tus empleados. Lo escriben en el móvil del cliente para poner un sello o dar el premio.</p>"+(S.codSellos?'<p><span class="chip si">Creado</span></p>':'<p><span class="chip no">Sin crear</span></p>')+campo("s1",S.codSellos?"Código nuevo":"Elige el código","text",'class="cod" inputmode="numeric" autocomplete="off" maxlength="6"',"De 4 a 6 números. Cámbialo cuando quieras; el anterior deja de servir."),S.codSellos?"Cambiar el código":"Guardar el código")
    +'<section class="card"><div class="campo"><label for="esp">Tiempo mínimo entre dos sellos del mismo cliente</label><select id="esp">'+[[0,"Sin límite"],[1,"1 hora"],[3,"3 horas"],[12,"12 horas"]].map(function(o){return '<option value="'+o[0]+'" '+(S.espera===o[0]?"selected":"")+">"+o[1]+"</option>";}).join("")+'</select><span class="muted">Si alguien descubre el código, así no puede llenar la tarjeta de golpe.</span></div></section>'
    +form("premio","<h2>Premio</h2>"+campo("pr","Qué regalas con 10 sellos","text",'maxlength="60" value="'+esc(S.premio)+'"'),"Guardar premio")
    +'<section class="card cartel"><p class="marca">Dayrona</p><p style="font-weight:600;color:var(--negro)">Escanea, hazte socio y llévate:<br>'+elPremio()+'</p><div class="qr" id="qrp"></div></section><p class="nota">Cartel para mesas y barra. Al escanearlo se abre Dayrona Clientes para instalarla.</p>'
    +form("roc-cambiar","<h2>Cambiar mi código</h2>"+codigo("r0","Código actual",10)+codigo("n1","Código nuevo",10,"De 6 a 10 números.")+codigo("n2","Repítelo",10)+VER,"Cambiar mi código")
    +form("negocio",'<h2>Datos del negocio</h2><p class="muted">Salen en el aviso legal y en la política de privacidad.</p>'+campo("g-tit","Titular","text",'maxlength="80" value="'+esc(N.titular)+'"')+campo("g-nif","NIF","text",'maxlength="12" value="'+esc(N.nif)+'"')+campo("g-dom","Dirección del titular","text",'maxlength="120" value="'+esc(N.domicilio)+'"')+campo("g-mail","Email de contacto","email",'maxlength="120" value="'+esc(N.email)+'"'),"Guardar datos")
    +'<section class="card"><h2>Empezar de cero</h2><p class="muted">Borra socios, códigos y ajustes de este móvil.</p><button class="btn rojo" data-a="todo-cero">Borrar todo</button></section>';}
  return cab("roc",A,{resumen:"Resumen",clientes:"Socios",ajustes:"Ajustes"}[tab.r],'<button class="txt" data-a="salir-roc">Cerrar</button>')+'<main class="main">'+h+"</main>"+menu("r",[["resumen","Resumen","resumen"],["clientes","Socios","cuenta"],["ajustes","Ajustes","ajustes"]]);}

/* ----- Legal ----- */
function dato(v,t){return v?esc(v):'<span class="falta">['+t+"]</span>";}
function legal(t,h){return cab("","Información legal",t,'<button class="txt" data-ir="'+antes+'">Volver</button>')+'<main class="main"><article class="card legal">'+h+"</article>"+pie()+"</main>";}
function quien(){var N=S.negocio;return "<ul><li>Titular: "+dato(N.titular,"nombre")+"</li><li>NIF: "+dato(N.nif,"pendiente de Rocío")+"</li><li>Dirección: "+dato(N.domicilio,"pendiente de Rocío")+"</li><li>Email: "+dato(N.email,"email")+"</li><li>Teléfono: 968 448 596</li></ul>";}
function vAviso(){return legal("Aviso legal","<h3>Quién está detrás</h3>"+quien()+"<h3>Qué es esta aplicación</h3><p>Es la tarjeta de sellos de la Pizzería Hamburguesería Dayrona. Apuntarse es gratis.</p><h3>Cómo funciona</h3><ul><li>Se da un sello por pedido y lo pone el personal.</li><li>Con 10 sellos recibes el premio que se ve en tu tarjeta, y la cuenta vuelve a cero.</li><li>Los sellos no se cambian por dinero ni se pasan a otra persona.</li><li>Si se detecta un uso fraudulento, Dayrona puede anular los sellos afectados.</li></ul>");}
function vPriv(){return legal("Política de privacidad","<h3>Responsable de tus datos</h3>"+quien()+'<h3>Qué guardamos</h3><ul><li>Tu nombre y tu email.</li><li>Tu contraseña, protegida de forma que nadie puede leerla.</li><li>Tus sellos y premios: cuándo se dieron.</li></ul><h3>Para qué</h3><p>Para llevar tu tarjeta de sellos, darte el premio y evitar trampas. No te enviamos publicidad.</p><h3>Por qué podemos hacerlo</h3><p>Porque hace falta para darte el servicio que pides al hacerte socio (artículo 6.1.b del RGPD). Evitar trampas responde a nuestro interés legítimo (artículo 6.1.f).</p><h3>Cuánto tiempo</h3><p>Mientras seas socio. Si borras tu cuenta, se borran tus datos, salvo los que la ley obligue a conservar.</p><h3>Quién más los ve</h3><p>El personal autorizado de Dayrona y la empresa que aloja la aplicación: '+dato(S.negocio.servidor,"proveedor y país, por decidir")+'. No los vendemos.</p><h3>Edad mínima</h3><p>16 años.</p><h3>Tus derechos</h3><p>Puedes pedir ver, corregir, borrar o llevarte tus datos, limitar su uso u oponerte, escribiendo a '+dato(S.negocio.email,"email")+'. También puedes borrar tu cuenta desde «Mi cuenta». Si no quedas conforme, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>');}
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
window.addEventListener("appinstalled",function(){pwa=null;S.instVisto.c=1;guardar();cerrar();pintar();aviso("Instalada. Ábrela desde el icono de tu pantalla de inicio.");});
function pasos(app){var an=esAndroid()!==verOtro,nom="Dayrona",fin="<li>Toca "+(an?"el menú <b>⋮</b>, arriba a la derecha":"<b>Compartir</b> (el cuadrado con la flecha)")+".</li><li>Elige <b>"+(an?(WEB?"Instalar aplicación":"Añadir a pantalla de inicio"):"Añadir a pantalla de inicio")+"</b> y confirma.</li>";
  return '<ol class="pasos">'+(WEB?"":'<li>Copia el enlace y pégalo en <b>'+(an?"Chrome":"Safari")+'</b>.<div class="enlace" style="margin-top:6px"><input readonly aria-label="Enlace de '+nom+'" value="'+enlaceApp(app)+'"><button class="btn" type="button" data-a="copiar">Copiar</button></div></li>')+fin+'<li>Ábrela desde su icono y entra.</li></ol>'+(WEB?'<p class="muted">¿No te sale? Abre esta página en '+(an?"Chrome":"Safari")+", no desde Instagram o WhatsApp.</p>":'<p class="muted">En esta versión de prueba el enlace solo abre con tu cuenta de Claude.</p>')+'<button class="txt" type="button" data-a="otro:'+app+'">'+(an?"Tengo iPhone":"Tengo Android")+"</button>";}

/* ===== Acciones ===== */
var tec=null;
function pedirCodigo(que){tec={que:que,v:"",ocup:false};abrir('<h2 id="mt" style="text-align:center">'+(que==="sello"?"Poner un sello":"Dar el premio")+'</h2><p style="text-align:center">Solo para el personal de Dayrona. Escribe el código.</p><div class="puntos" id="puntos" aria-live="polite"></div><p class="err" id="terr" role="alert" style="text-align:center"></p><div class="teclas">'+[1,2,3,4,5,6,7,8,9,"C",0,"←"].map(function(k){return '<button data-a="tecla:'+k+'"'+(k==="C"?' aria-label="Borrar todo"':k==="←"?' aria-label="Borrar"':"")+">"+k+"</button>";}).join("")+'</div><button class="btn linea" data-a="cerrar">Cancelar</button>',function(){tec=null;});puntos();}
function puntos(){var o="";for(var i=0;i<S.codN;i++)o+='<i class="'+(i<tec.v.length?"on":"")+'"></i>';$("puntos").innerHTML=o;$("puntos").setAttribute("aria-label",tec.v.length+" de "+S.codN+" números");}
async function tecla(k){if(!tec||tec.ocup)return;$("terr").textContent="";if(k==="C")tec.v="";else if(k==="←")tec.v=tec.v.slice(0,-1);else if(tec.v.length<S.codN)tec.v+=k;puntos();if(tec.v.length<S.codN||k==="C"||k==="←")return;
  var b=bloqueo("sel"),T=tec,m="";if(b)m=textoBloqueo(b);else{T.ocup=true;var ok=await esClave(T.v,S.codSellos);if(tec!==T)return;T.ocup=false;if(ok){acierto("sel");return hacer(T.que);}m=fallo("sel","Ese código no es correcto.","código de sellos");}
  T.v="";puntos();$("terr").textContent=m;var P=$("puntos");P.classList.remove("mal");void P.offsetWidth;P.classList.add("mal");}
document.addEventListener("keydown",function(e){if(!tec||e.ctrlKey||e.metaKey)return;if(/^\d$/.test(e.key))tecla(e.key);else if(e.key==="Backspace")tecla("←");});
function hacer(que){var c=S.clientes[S.sesCli];if(!c){cerrar();return pintar();}var n,h;
  if(que==="premio"){if(c.sellos.length<TOTAL)return cerrar();c.sellos=[];c.premios++;apuntar("premio","",c.nombre);n=TOTAL;h="<h2 id=\"mt\">¡Premio entregado!</h2><p>"+elPremio()+". ¡Que aproveche!</p>";}
  else{if(c.sellos.length>=TOTAL)return cerrar();c.sellos.push(Date.now());n=c.sellos.length;apuntar("sello","",c.nombre);h="<h2 id=\"mt\">"+(n===TOTAL?"¡Pizza completa!":"¡Sello puesto!")+'</h2><p class="cuenta">'+n+"<small> de "+TOTAL+"</small></p><p>"+(n===TOTAL?"Ya puedes pedir: <b>"+elPremio()+"</b>.":animo(n,TOTAL-n))+"</p>";}
  S.registro[0].cid=c.id;guardar();cerrar();pintar();window.scrollTo(0,0);
  $("aviso").hidden=true;var F="";for(var i=0;i<26;i++)F+='<i style="left:'+(i*37%100)+"%;background:"+["#F6C544","#c1402a","#2f7a37","#fff"][i%4]+";animation-delay:"+(i%9*.12).toFixed(2)+"s;--g:"+(i*83%360)+'deg"></i>';
  abrir('<div class="confeti" aria-hidden="true">'+F+"</div>"+pizza(n,que==="sello"?n-1:-1)+h+'<p class="hora">'+fF.format(Date.now())+'</p><button class="btn gordo" data-a="cerrar">'+(que==="premio"?"Empezar otra pizza":"Ver mi tarjeta")+"</button>");$("capas").firstChild.classList.add("fiesta");}
function errCodigo(a,b,min,max){if(!new RegExp("^\\d{"+min+","+max+"}$").test(a))return "Tiene que tener de "+min+" a "+max+" números.";if(codigoFacil(a))return "Ese código es muy fácil de adivinar. Elige otro.";if(b!=null&&a!==b)return "Los dos códigos no coinciden.";return "";}
async function fijarRocio(c){S.rocio=await guardarClave(c);var r=nuevaRecuperacion();S.recuperar=await guardarClave(r.replace(/-/g,""));acierto("roc");rocioT=Date.now();olvido=false;apuntar("codigo","Rocío","zona de Rocío");guardar();pintar();mostrarClave("Apunta tu código de recuperación","Si olvidas tu código, es la única forma de volver a entrar. No se vuelve a mostrar.",r,true);}
function v(id){return $(id).value;}
var F={
 alta:async function(){var n=v("a-nom").trim(),m=v("a-mail").trim().toLowerCase(),p=v("a-pw");
  if(!n)return "Escribe tu nombre.";if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m))return "Revisa el email, parece incompleto.";if(p.length<8)return "La contraseña necesita al menos 8 caracteres.";if(sinTildes(p)===m||/^(.)\1+$/.test(p)||/^(12345678|contrasena|password)/.test(sinTildes(p)))return "Esa contraseña es muy fácil de adivinar. Elige otra.";
  if(!$("a-ok").checked)return "Marca la casilla para confirmar tu edad y la política de privacidad.";if(Object.values(S.clientes).some(function(c){return c.email===m;}))return "Ya hay una tarjeta con ese email. Inicia sesión.";
  var id=hex(azar(8)),k=await guardarClave(p);S.clientes[id]={id:id,nombre:n,email:m,clave:k,sellos:[],premios:0,alta:Date.now()};S.sesCli=id;if(S.cookies&&S.cookies.pref)S.emailRec=m;registro=false;tab.c="tarjeta";guardar();pintar();window.scrollTo(0,0);aviso("Tu tarjeta está lista");},
 entrar:async function(){var m=v("e-mail").trim().toLowerCase(),p=v("e-pw"),b=bloqueo("cli");if(b)return textoBloqueo(b);if(!m||!p)return "Escribe tu email y tu contraseña.";
  var c=Object.values(S.clientes).find(function(c){return c.email===m;}),ok=await esClave(p,c&&c.clave||{s:"x",h:""});if(!ok)return fallo("cli","El email o la contraseña no son correctos.","Clientes");
  acierto("cli");S.sesCli=c.id;if(S.cookies&&S.cookies.pref)S.emailRec=m;tab.c="tarjeta";guardar();pintar();window.scrollTo(0,0);},
 pw:async function(){var c=S.clientes[S.sesCli],b=bloqueo("cli");if(b)return textoBloqueo(b);if(!await esClave(v("w0"),c.clave))return fallo("cli","La contraseña actual no es correcta.","Clientes");if(v("w1").length<8)return "La nueva necesita al menos 8 caracteres.";c.clave=await guardarClave(v("w1"));acierto("cli");guardar();cerrar();aviso("Contraseña cambiada");},
 "roc-crear":async function(){if(S.rocio)return void pintar();var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;await fijarRocio(v("n1"));},
 "roc-entrar":async function(){var b=bloqueo("roc");if(b)return textoBloqueo(b);if(!await esClave(v("r-cod"),S.rocio))return fallo("roc","Ese código no es correcto.","Zona de Rocío");acierto("roc");rocioT=Date.now();tab.r="resumen";guardar();pintar();},
 "roc-rec":async function(){var b=bloqueo("roc");if(b)return textoBloqueo(b);var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;if(!await esClave(v("rec").toUpperCase().replace(/[^A-Z0-9]/g,""),S.recuperar))return fallo("roc","El código de recuperación no es correcto.","Zona de Rocío");await fijarRocio(v("n1"));},
 "roc-cambiar":async function(){if(!esRocio())return void pintar();var b=bloqueo("roc");if(b)return textoBloqueo(b);var e=errCodigo(v("n1"),v("n2"),6,10);if(e)return e;if(!await esClave(v("r0"),S.rocio))return fallo("roc","Tu código actual no es correcto.","Zona de Rocío");await fijarRocio(v("n1"));},
 "cod-sellos":async function(){if(!esRocio())return void pintar();var c=v("s1"),e=errCodigo(c,null,4,6);if(e)return e;S.codSellos=await guardarClave(c);S.codN=c.length;acierto("sel");apuntar("codigo","Rocío","código de sellos");guardar();pintar();aviso("Guardado. Dáselo a tus empleados.");},
 premio:async function(){if(!esRocio())return void pintar();if(!v("pr").trim())return "Escribe el premio.";S.premio=v("pr").trim();guardar();pintar();aviso("Premio guardado");},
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
 "salir-roc":function(){rocioT=0;pintar();},
 pedir:function(que){var c=S.clientes[S.sesCli],u=c&&c.sellos[c.sellos.length-1];if(!c)return pintar();
  if(!S.codSellos)return void abrir('<h2 id="mt">Todavía no se pueden poner sellos</h2><p>Falta que Rocío cree el código de sellos en su zona.</p><button class="btn" data-a="cerrar">Entendido</button>');
  if(que==="sello"&&S.espera&&u&&Date.now()-u<S.espera*36e5)return void abrir('<h2 id="mt">Este pedido ya tiene su sello</h2><p>Podrás sumar otro a partir del '+fF.format(u+S.espera*36e5)+'.</p><button class="btn" data-a="cerrar">Entendido</button>');pedirCodigo(que);},
 tecla:function(k){tecla(k);},
 cat:function(k){cat=k;buscar="";pintar();},
 deshacer:function(){var c=S.clientes[S.sesCli],u=S.registro[0];if(!c||!u||u.que!=="sello"||u.cid!==c.id||Date.now()-u.t>MIN)return pintar();c.sellos.pop();u.que="deshacer";guardar();pintar();aviso("Sello deshecho");},
 rcli:conRocio(function(id){var c=S.clientes[id];abrir('<h2 id="mt">'+esc(c.nombre)+'</h2><p class="muted" style="overflow-wrap:anywhere">'+esc(c.email)+"</p><p>"+plural(c.sellos.length,"sello","sellos")+" · "+plural(c.premios,"premio","premios")+"</p>"+(c.sellos.length?'<button class="btn linea" data-a="rquitar:'+id+'">Quitar un sello</button>':"")+'<button class="btn rojo" data-a="rborrar:'+id+'">Borrar socio</button><button class="btn" data-a="cerrar">Cerrar</button>');}),
 rquitar:conRocio(function(id){var c=S.clientes[id];c.sellos.pop();apuntar("quitar","Rocío",c.nombre);S.registro[0].cid=id;guardar();cerrar();pintar();aviso("Sello quitado");}),
 rborrar:conRocio(function(id){var c=S.clientes[id];cerrar();preguntar("¿Borrar a "+esc(c.nombre)+"?","Se borran sus datos y sus sellos. No se puede deshacer.","Borrar socio",function(){delete S.clientes[id];S.registro=S.registro.filter(function(r){return r.cid!==id;});if(S.sesCli===id)S.sesCli=null;guardar();pintar();},true);}),
 "todo-cero":conRocio(function(){preguntar("¿Borrar todo?","Se borran socios, códigos y ajustes de este móvil. No se puede deshacer.","Borrar todo",function(){S=inicial();rocioT=0;tab.r="resumen";guardar();if(APP)pintar();else ir("inicio");},true);}),
 instalar:async function(app){if(pwa){var p=pwa;pwa=null;p.prompt();return;}abrir('<h2 id="mt">Instalar en tu móvil</h2>'+pasos(app)+'<button class="btn linea" data-a="cerrar">Cerrar</button>');},
 otro:function(app){verOtro=!verOtro;A.instalar(app);},
 "inst-no":function(k){S.instVisto[k]=1;guardar();pintar();},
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
document.addEventListener("input",function(e){if(e.target.id==="buscar"){buscar=e.target.value;$("lista").innerHTML=vista==="rocio"?listaCli("rcli"):listaCarta();}});
document.addEventListener("change",function(e){if(e.target.id==="esp"&&esRocio()){S.espera=+e.target.value;guardar();aviso("Guardado");}});
ruta();
})();

if('serviceWorker' in navigator)navigator.serviceWorker.register(document.documentElement.dataset.app?'../sw.js':'sw.js').catch(function(){});
