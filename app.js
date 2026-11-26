/* ==========================================================================
   Dayrona · app (PWA) · v3
   Apartados: Inicio · Carta · Sellos · Pedido · El local · Mi cuenta
   ========================================================================== */

/* ---------- 1. DATOS DEL NEGOCIO (no inventar: lo que falta va a null) ---------- */
const NEGOCIO = {
  nombre: "Pizzería Hamburguesería Dayrona",
  direccion: "Calle Alfonso Ortega Carmona, 2 Bajo, 30880, Águilas, Murcia",
  lat: 37.407418,
  lon: -1.576622,
  telefono: "+34968448596",
  telefonoTexto: "+34 968 44 85 96",
  web: "https://www.pizzeriadayrona.com",
  webTexto: "www.pizzeriadayrona.com",
  pedidoOnline: "https://www.pizzeriadayrona.com/realizar-pedido",  // su web: pedido para recoger en el local
  instagram: "https://www.instagram.com/pizzeria_dayrona/",
  facebook: "https://www.facebook.com/PizzHambDayrona/",
  fotoLocal: "img/fachada-pizzeria.jpg",                            // foto copiada de su web

  // PENDIENTES: rellenar cuando el negocio los facilite
  platoDelDia: null,      // { titulo: "...", detalle: "...", precio: 0 }
  premioSellos: null,     // texto del premio al llegar a 10 sellos
  enlaceResenas: null     // enlace de Google para dejar reseña
};

/* Horario: índice = día de la semana de JS (0 domingo … 6 sábado). null = cerrado */
const HORARIO = {
  1: ["19:30", "23:30"],
  2: ["19:30", "23:30"],
  3: null,
  4: ["19:30", "23:30"],
  5: ["19:30", "23:30"],
  6: ["19:30", "24:00"],
  0: ["19:30", "23:30"]
};
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];

const SELLOS_META = 10;
const RADIO_AVISO_M = 100;
const AVISO_TEXTO = "Estás al lado. Consigue tu sello.";

/* Extras de pizza (venían en la versión anterior de la app; precio por confirmar con Dayrona) */
const EXTRAS_PIZZA = ["Queso extra", "Bacon", "Champiñones", "Jamón york", "Huevo", "Aceitunas", "Cebolla", "Guindillas", "Atún", "Maíz"];
const PRECIO_EXTRA = 0.80;

/* La carta se carga desde carta.json (copiada de la web oficial) */
let CARTA = {};
let NOTAS = {};
let cartaError = false;

/* Ilustración y color de cada tipo de comida */
const CATS = {
  "Pizzas":       { emoji: "🍕", color: "#e8361e", txt: "#ffffff" },
  "Hamburguesas": { emoji: "🍔", color: "#ff7b1c", txt: "#141414" },
  "Ensaladas":    { emoji: "🥗", color: "#1a9e4b", txt: "#ffffff" },
  "Sándwiches":   { emoji: "🥪", color: "#ffc21a", txt: "#141414" },
  "Bocadillos":   { emoji: "🥖", color: "#b8642d", txt: "#ffffff" },
  "Bebidas":      { emoji: "🥤", color: "#1f7ae0", txt: "#ffffff" },
  "Postres":      { emoji: "🍨", color: "#ec4c8b", txt: "#ffffff" },
  "Favoritos":    { emoji: "❤️", color: "#141414", txt: "#ffc21a" }
};
const FAVORITOS = "Favoritos";
const metaCat = c => CATS[c] || { emoji: "🍽️", color: "#ffc21a", txt: "#141414" };
const estiloCat = c => `--c:${metaCat(c).color};--c-txt:${metaCat(c).txt}`;

/* ---------- 2. UTILIDADES ---------- */
const $ = id => document.getElementById(id);
const eur = n => Number(n).toFixed(2).replace(".", ",") + " €";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const aMin = hhmm => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const hora = h => (h === "24:00" ? "00:00" : h);
const duracion = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
const fechaCorta = iso => new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const urlInstalar = () => new URL("instalar.html", location.href).href;

const Storage = {
  get(k, def) { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  setRaw(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
};

async function hash(t) {
  try {
    if (crypto && crypto.subtle) {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  let h = 0; for (let i = 0; i < t.length; i++) { h = ((h << 5) - h) + t.charCodeAt(i); h |= 0; }
  return "fb_" + Math.abs(h).toString(16);
}

function codigoCliente(email) {
  let acc = 1992; const s = String(email || "").toLowerCase();
  for (let i = 0; i < s.length; i++) acc = (acc * 31 + s.charCodeAt(i)) % 9000;
  return `DAY-${1000 + acc}`;
}

const hoy = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
const claveHoy = () => { const h = hoy(); return `${h.y}-${h.m}-${h.d}`; };
const esBisiesto = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function esCumple(fnac) {
  if (!fnac) return false;
  const [, m, d] = fnac.split("-").map(Number); const h = hoy();
  if (m === 2 && d === 29 && !esBisiesto(h.y)) return h.m === 2 && h.d === 28;
  return h.m === m && h.d === d;
}
function diasHastaCumple(fnac) {
  if (!fnac || esCumple(fnac)) return 0;
  const [, m, d] = fnac.split("-").map(Number); const h = hoy();
  const base = new Date(h.y, h.m - 1, h.d);
  const en = y => new Date(y, m - 1, (m === 2 && d === 29 && !esBisiesto(y)) ? 28 : d);
  let p = en(h.y); if (p <= base) p = en(h.y + 1);
  return Math.round((p - base) / 86400000);
}

let toastT;
function toast(msg) {
  $("toastMsg").textContent = msg; $("toast").classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 2400);
}
let pushT;
function banner(titulo, cuerpo) {
  $("pushTitle").textContent = titulo; $("pushBody").textContent = cuerpo;
  $("pushBanner").classList.remove("hidden");
  clearTimeout(pushT); pushT = setTimeout(() => $("pushBanner").classList.add("hidden"), 8000);
}
$("pushClose").onclick = () => $("pushBanner").classList.add("hidden");

function abrirModal(html) { $("modalContent").innerHTML = html; $("modalBackdrop").classList.remove("hidden"); document.body.style.overflow = "hidden"; }
function cerrarModal() { $("modalBackdrop").classList.add("hidden"); document.body.style.overflow = ""; detenerEscaner(); }
$("modalBackdrop").addEventListener("click", e => { if (e.target === $("modalBackdrop")) cerrarModal(); });

function copiar(texto, ok) {
  const fin = r => toast(r ? (ok || "Copiado") : "No se pudo copiar");
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(() => fin(true), () => fin(false));
  else { try { const t = document.createElement("textarea"); t.value = texto; document.body.appendChild(t); t.select(); const r = document.execCommand("copy"); t.remove(); fin(r); } catch (e) { fin(false); } }
}

function qrSVG(texto) {
  try { const q = qrcode(0, "M"); q.addData(texto); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
  catch (e) { return `<span class="small muted">No se pudo generar el código QR.</span>`; }
}

/* ---------- 3. HORARIO: ¿abierto ahora? y cuenta atrás ---------- */
function estadoLocal(ahora = new Date()) {
  const dia = ahora.getDay();
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  const t = HORARIO[dia];
  if (t && min >= aMin(t[0]) && min < aMin(t[1])) {
    return { abierto: true, titulo: "¡Estamos abiertos!", sub: `Cerramos en <b>${duracion(aMin(t[1]) - min)}</b> · a las ${hora(t[1])}` };
  }
  if (t && min < aMin(t[0])) {
    return { abierto: false, titulo: "Ahora cerrado", sub: `Abrimos hoy a las <b>${t[0]}</b> · en ${duracion(aMin(t[0]) - min)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (dia + i) % 7, tt = HORARIO[d];
    if (tt) return { abierto: false, titulo: "Ahora cerrado", sub: `Abrimos ${i === 1 ? "mañana" : "el " + DIAS[d].toLowerCase()} a las <b>${tt[0]}</b>` };
  }
  return { abierto: false, titulo: "Ahora cerrado", sub: "" };
}
const textoTramo = t => (t ? `${t[0]} – ${hora(t[1])}` : "Cerrado");
const estadoHTML = () => {
  const e = estadoLocal();
  return `<section class="estado ${e.abierto ? "abierto" : "cerrado"}" id="estadoCard">
      <div class="estado-ico" aria-hidden="true">${e.abierto ? "🔥" : "🌙"}</div>
      <div><div class="estado-titulo">${e.titulo}</div><div class="estado-sub">${e.sub}</div></div>
    </section>`;
};
const pillHTML = id => {
  const e = estadoLocal();
  return `<span class="pill ${e.abierto ? "pill-abierto" : "pill-cerrado"}" id="${id}"><span class="dot"></span>${e.abierto ? "Abierto" : "Cerrado"}</span>`;
};
function refrescarEstado() {
  const c = $("estadoCard"); if (c) c.outerHTML = estadoHTML();
  ["pillPortada", "pillLocal"].forEach(id => { const p = $(id); if (p) p.outerHTML = pillHTML(id); });
}

/* ---------- 4. ESTADO, CUENTA, CARRITO Y FAVORITOS ---------- */
const app = $("app");
const VISTAS = ["inicio", "carta", "sellos", "pedido", "local", "cuenta"];
const vistaDeHash = () => { const h = location.hash.slice(1); return VISTAS.includes(h) ? h : null; };
let vista = vistaDeHash() || "inicio";
let cat = null;
let busqueda = "";
let modoAcceso = "login";
let simularCumple = false;
let carrito = Storage.get("dayrona_carrito", []);
let favs = new Set(Storage.get("dayrona_favs", []));

const DB = {
  usuarios: () => Storage.get("usuarios", {}),
  guardar: u => Storage.set("usuarios", u),
  sesion: () => Storage.raw("sesion"),
  setSesion: e => Storage.setRaw("sesion", e)
};
const usuarioActual = () => { const e = DB.sesion(); const u = e && DB.usuarios()[e]; return u ? { email: e, ...u } : null; };

const unidades = () => carrito.reduce((a, x) => a + x.qty, 0);
const totalCarrito = () => carrito.reduce((a, x) => a + x.precioUnitario * x.qty, 0);
function guardarCarrito() { Storage.set("dayrona_carrito", carrito); pintarCabecera(); }
function anadir(categoria, nombre, precio, extras = [], nota = "") {
  const ex = [...extras].sort(); const n = nota.trim();
  const clave = `${categoria}::${nombre}|${ex.join(",")}|${n}`;
  const it = carrito.find(x => x.clave === clave);
  if (it) it.qty++;
  else carrito.push({ clave, categoria, nombre, extras: ex, nota: n, precioUnitario: precio + ex.length * PRECIO_EXTRA, qty: 1 });
  guardarCarrito(); toast(`Añadido al pedido: ${nombre}`);
}
function cambiar(clave, d) {
  const i = carrito.findIndex(x => x.clave === clave); if (i < 0) return;
  carrito[i].qty += d; if (carrito[i].qty <= 0) carrito.splice(i, 1); guardarCarrito();
}
const qtySimple = (c, n) => (carrito.find(x => x.clave === `${c}::${n}||`) || {}).qty || 0;
function guardarUltimoPedido() {
  if (carrito.length) Storage.set("dayrona_ultimo", { f: new Date().toISOString(), items: carrito, nota: Storage.raw("dayrona_nota") || "" });
}

const claveFav = (c, n) => `${c}::${n}`;
function alternarFav(c, n) {
  const k = claveFav(c, n);
  if (favs.has(k)) { favs.delete(k); toast("Quitado de favoritos"); } else { favs.add(k); toast("❤️ Guardado en favoritos"); }
  Storage.set("dayrona_favs", [...favs]);
  return favs.has(k);
}
const platosFavoritos = () => [...favs].map(k => {
  const [c, n] = k.split("::"); const p = (CARTA[c] || []).find(x => x[0] === n);
  return p ? [c, ...p] : null;
}).filter(Boolean);

/* ---------- 5. INSTALAR Y COMPARTIR LA APP ---------- */
let eventoInstalar = null;
const esStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const esAndroid = () => /android/i.test(navigator.userAgent);
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); eventoInstalar = e; if (vista === "inicio") render(); });
window.addEventListener("appinstalled", () => { eventoInstalar = null; toast("¡App instalada! Búscala en tu pantalla de inicio"); render(); });

async function instalarApp() {
  if (eventoInstalar) {
    eventoInstalar.prompt();
    try { await eventoInstalar.userChoice; } catch (e) {}
    eventoInstalar = null; render(); return;
  }
  modalInstalar();
}
function modalInstalar() {
  const pasos = esIOS()
    ? `<ol class="pasos"><li>Abre esta página en <b>Safari</b>.</li><li>Pulsa <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elige <b>«Añadir a pantalla de inicio»</b> y pulsa <b>Añadir</b>.</li></ol>`
    : esAndroid()
      ? `<ol class="pasos"><li>Abre esta página en <b>Chrome</b>.</li><li>Pulsa el menú <b>⋮</b> de arriba a la derecha.</li><li>Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</li></ol>`
      : `<p class="small muted" style="margin:0">Escanea el código con la cámara del móvil para abrir la app e instalarla:</p><div class="qr" style="justify-self:center">${qrSVG(urlInstalar())}</div>`;
  abrirModal(`
    <div class="fila"><h3>Instala la app</h3><button class="btn btn-sm" id="mX" type="button" aria-label="Cerrar">✕</button></div>
    ${pasos}
    <p class="tiny muted" style="margin:0">Quedará en tu pantalla de inicio con el logo de Dayrona, como cualquier otra app.</p>`);
  $("mX").onclick = cerrarModal;
}
async function compartirApp() {
  const datos = { title: "Dayrona", text: "Instala la app de Pizzería Dayrona: carta, sellos y horario.", url: urlInstalar() };
  if (navigator.share) { try { await navigator.share(datos); } catch (e) {} }
  else copiar(datos.url, "Enlace de la app copiado");
}
function avisoInstalarHTML() {
  if (esStandalone() || Storage.raw("dayrona_no_instalar") === "1") return "";
  if (!eventoInstalar && !esIOS() && !esAndroid()) return "";
  return `<section class="instalar-aviso">
      <img src="icons/icon-192.png" alt="">
      <div><b>Instala la app</b>Tenla en tu pantalla de inicio con el logo de Dayrona.</div>
      <button class="btn btn-sm btn-amarillo" id="btnInstalar" type="button">Instalar</button>
      <button class="cerrar" id="noInstalar" type="button" aria-label="No volver a mostrar">✕</button>
    </section>`;
}

/* ---------- 6. SELLOS (prototipo: libro de sellos guardado en este dispositivo) ---------- */
const Sellos = {
  todos: () => Storage.get("dayrona_sellos", {}),
  de(codigo) { return this.todos()[codigo] || { sellos: 0, premios: 0, historial: [] }; },
  _guardar(codigo, r) { const t = this.todos(); t[codigo] = r; Storage.set("dayrona_sellos", t); },
  sumar(codigo) {
    const r = this.de(codigo);
    if (r.sellos >= SELLOS_META) return { ok: false, msg: "La tarjeta está completa. Canjea el premio primero." };
    r.sellos++; r.historial.unshift({ t: "sello", f: new Date().toISOString() });
    this._guardar(codigo, r); return { ok: true, r };
  },
  canjear(codigo) {
    const r = this.de(codigo);
    if (r.sellos < SELLOS_META) return { ok: false, msg: "Aún no tiene los 10 sellos." };
    r.sellos = 0; r.premios++; r.historial.unshift({ t: "canje", f: new Date().toISOString() });
    this._guardar(codigo, r); return { ok: true, r };
  }
};
let modoPersonal = false;   // solo se activa con el PIN del personal, nunca se guarda

/* ---------- 7. CABECERA Y NAVEGACIÓN ---------- */
function pintarCabecera() {
  const n = unidades(); const u = usuarioActual();
  $("navBadge").textContent = n; $("navBadge").classList.toggle("hidden", n === 0);
  $("hdrCart").classList.toggle("hidden", n === 0);
  $("hdrCart").innerHTML = `🛒 ${n}`;
  $("hdrUser").innerHTML = u ? esc(u.nombre.charAt(0).toUpperCase())
    : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`;
}
$("hdrCart").onclick = () => ir("pedido");
$("hdrUser").onclick = () => ir("cuenta");
$("brandBtn").onclick = () => ir("inicio");
document.querySelectorAll(".nav-btn").forEach(b => b.onclick = () => ir(b.dataset.v));

/* Cada apartado tiene su propia dirección (#carta, #sellos…): el botón «atrás» del móvil vuelve al anterior */
function ir(v) {
  if (v !== "sellos") modoPersonal = false;
  const destino = v === "inicio" ? location.pathname + location.search : "#" + v;
  if ((vistaDeHash() || "inicio") !== v) history.pushState(null, "", destino);
  vista = v; window.scrollTo(0, 0); render();
}
window.addEventListener("popstate", () => {
  vista = vistaDeHash() || "inicio";
  if (vista !== "sellos") modoPersonal = false;
  cerrarModal(); window.scrollTo(0, 0); render();
});
function render() {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("on", b.dataset.v === vista));
  pintarCabecera(); detenerEscaner();
  ({ inicio: vInicio, carta: vCarta, sellos: vSellos, pedido: vPedido, local: vLocal, cuenta: vCuenta }[vista] || vInicio)();
}

/* ---------- 8. INICIO ---------- */
function vInicio() {
  const pd = NEGOCIO.platoDelDia;
  const cats = Object.keys(CARTA);
  const totalPlatos = cats.reduce((a, c) => a + CARTA[c].length, 0);
  const u = usuarioActual();
  const infoSellos = u ? `${Sellos.de(codigoCliente(u.email)).sellos} de ${SELLOS_META}` : "Consigue tu premio";
  app.innerHTML = `
    <div class="vista">
      ${avisoInstalarHTML()}

      <section class="portada">
        ${pillHTML("pillPortada")}
        <span class="kicker">Desde 1992 · Águilas</span>
        <h1>Pizzería<br><span>Dayrona</span></h1>
        <p>Pizzas, hamburguesas, ensaladas, sándwiches y bocadillos.</p>
        <div class="foto-marco">
          ${NEGOCIO.fotoLocal
            ? `<img src="${esc(NEGOCIO.fotoLocal)}" alt="Fachada de ${esc(NEGOCIO.nombre)}">`
            : `<div class="vacio">Foto del local pendiente</div>`}
        </div>
      </section>

      ${estadoHTML()}

      <div class="tiles">
        <a class="tile t-rojo" href="tel:${NEGOCIO.telefono}"><span class="tile-ico">📞</span><span>Llamar<small>${NEGOCIO.telefonoTexto}</small></span></a>
        <button class="tile t-amarillo" type="button" data-ir="carta"><span class="tile-ico">🍕</span><span>Ver la carta<small>${totalPlatos ? `${totalPlatos} platos` : "Pizzas y más"}</small></span></button>
        <button class="tile t-negro" type="button" data-ir="sellos"><span class="tile-ico">⭐</span><span>Mis sellos<small>${infoSellos}</small></span></button>
        <a class="tile t-verde" href="https://www.google.com/maps/dir/?api=1&destination=${NEGOCIO.lat},${NEGOCIO.lon}" target="_blank" rel="noopener"><span class="tile-ico">🧭</span><span>Cómo llegar<small>Águilas, Murcia</small></span></a>
      </div>

      <a class="pide-online" href="${NEGOCIO.pedidoOnline}" target="_blank" rel="noopener">
        <span class="grande" aria-hidden="true">🛍️</span>
        <span><b>Pide online</b><span>Haz el pedido en su web y recógelo en el local</span></span>
        <span class="flechita" aria-hidden="true">→</span>
      </a>

      <section class="oferta">
        <div class="oferta-emoji" aria-hidden="true">${pd ? "⭐" : "🍕"}</div>
        <span class="kicker">Plato / oferta del día</span>
        ${pd
          ? `<h3>${esc(pd.titulo)}</h3>${pd.detalle ? `<p class="small" style="margin:6px 0 0">${esc(pd.detalle)}</p>` : ""}${pd.precio != null ? `<p style="margin:8px 0 0;color:var(--amarillo);font-family:var(--f-titulo);font-size:22px">${eur(pd.precio)}</p>` : ""}`
          : `<h3>Por confirmar</h3><p class="small" style="margin:4px 0 0;color:#d9d1c1">Aquí aparecerá el plato o la oferta del día.</p>`}
      </section>

      ${CARTA["Pizzas"] ? `
        <section class="sorpresa">
          <span class="dado" aria-hidden="true">🎲</span>
          <div><h3>¿No sabes qué pedir?</h3><p>Te elegimos una pizza de la carta.</p></div>
          <button class="btn btn-rojo" id="btnSorpresa" type="button">🎲 Sorpréndeme</button>
        </section>` : ""}

      ${cats.length ? `
        <div class="titulo-sec"><h3>Nuestra carta</h3><button class="btn btn-sm btn-plano" type="button" data-ir="carta">Ver todo →</button></div>
        <div class="cats-inicio">
          ${cats.map(c => `<button class="cat-tile" type="button" data-cat="${esc(c)}" style="${estiloCat(c)}"><span class="cat-emoji">${metaCat(c).emoji}</span>${esc(c)}<small>${CARTA[c].length} ${CARTA[c].length === 1 ? "plato" : "platos"}</small></button>`).join("")}
        </div>` : ""}
    </div>`;
  app.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => ir(b.dataset.ir));
  app.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { cat = b.dataset.cat; busqueda = ""; ir("carta"); });
  if ($("btnSorpresa")) $("btnSorpresa").onclick = sorpresa;
  if ($("btnInstalar")) $("btnInstalar").onclick = instalarApp;
  if ($("noInstalar")) $("noInstalar").onclick = () => { Storage.setRaw("dayrona_no_instalar", "1"); render(); };
}

function sorpresa() {
  const pizzas = CARTA["Pizzas"] || []; if (!pizzas.length) return;
  const [n, p, d] = pizzas[Math.floor(Math.random() * pizzas.length)];
  abrirModal(`
    <div class="sorteo">
      <div class="grande" aria-hidden="true">🍕</div>
      <span class="kicker" style="color:var(--amarillo)">Hoy te toca…</span>
      <h3>${esc(n)}</h3>
      ${d ? `<p class="small" style="margin:0">${esc(d)}</p>` : ""}
      <span class="precio">${eur(p)}</span>
    </div>
    <div class="fila-btn">
      <button class="btn" id="otra" type="button">🎲 Otra</button>
      <button class="btn btn-rojo" id="laQuiero" type="button">Añadir al pedido</button>
    </div>
    <button class="btn btn-sm btn-plano" id="mX" type="button" style="justify-self:center">Cerrar</button>`);
  $("otra").onclick = sorpresa;
  $("laQuiero").onclick = () => { anadir("Pizzas", n, p); cerrarModal(); };
  $("mX").onclick = cerrarModal;
}

/* ---------- 9. CARTA ---------- */
const ordenSecciones = () => (platosFavoritos().length ? [FAVORITOS] : []).concat(Object.keys(CARTA));
const platosDe = c => (c === FAVORITOS ? platosFavoritos() : (CARTA[c] || []).map(p => [c, ...p]));

function vCarta() {
  const secs = ordenSecciones();
  if (!cat || !secs.includes(cat)) cat = secs[0] || null;
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Recién hecha</span><h2>La carta</h2></div></div>
      <div class="buscador">
        <svg class="lupa" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <input id="busc" type="search" inputmode="search" placeholder="Busca un plato o ingrediente" value="${esc(busqueda)}" aria-label="Buscar en la carta">
        <button id="limpiar" class="limpiar ${busqueda ? "" : "hidden"}" type="button" aria-label="Borrar búsqueda">✕</button>
      </div>
      <div class="barra-cats" id="chips">
        <button type="button" class="flecha" id="chipsIzq" aria-label="Ver tipos anteriores">‹</button>
        <div class="chips" id="chipsList" role="tablist" aria-label="Tipos de comida"></div>
        <button type="button" class="flecha" id="chipsDer" aria-label="Ver más tipos">›</button>
      </div>
      <div id="lista" style="display:grid;gap:12px"></div>
      <p class="tiny muted" style="text-align:center;margin:0">Si tienes alguna alergia o intolerancia, avísanos antes de pedir.</p>
    </div>`;
  const inp = $("busc");
  inp.oninput = () => { busqueda = inp.value; $("limpiar").classList.toggle("hidden", !busqueda); pintarChips(); pintarLista(); };
  $("limpiar").onclick = () => { busqueda = ""; inp.value = ""; $("limpiar").classList.add("hidden"); pintarChips(); pintarLista(); inp.focus(); };
  pintarChips(); pintarLista();
  if (cat && cat !== secs[0]) requestAnimationFrame(() => irACategoria(cat, false));
}

/* Barra de tipos de comida: fija arriba, salta a cada sección y marca la que estás viendo */
const idSec = c => "sec-" + ordenSecciones().indexOf(c);
const altoFijo = () => ($("chips")?.getBoundingClientRect().bottom || 0) + 8;
function irACategoria(c, suave = true) {
  if (busqueda) { busqueda = ""; $("busc").value = ""; $("limpiar").classList.add("hidden"); pintarLista(); }
  const s = $(idSec(c)); if (!s) return;
  const chipsH = $("chips").offsetHeight + 8, topH = document.querySelector(".top").offsetHeight;
  window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - topH - chipsH, behavior: suave ? "smooth" : "auto" });
  marcarChip(c);
}
function marcarChip(c) {
  cat = c;
  const bar = $("chipsList"); if (!bar) return;
  bar.querySelectorAll(".chip").forEach(b => {
    const on = b.dataset.c === c && !busqueda;
    b.classList.toggle("on", on); b.setAttribute("aria-selected", on);
    if (on) bar.scrollTo({ left: b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
  });
}
let scrollPend = false;
window.addEventListener("scroll", () => {
  if (vista !== "carta" || busqueda || scrollPend) return;
  scrollPend = true;
  requestAnimationFrame(() => {
    scrollPend = false;
    const secs = ordenSecciones(); if (!secs.length) return;
    const limite = altoFijo() + 20; let actual = secs[0];
    for (const c of secs) { const s = $(idSec(c)); if (s && s.getBoundingClientRect().top <= limite) actual = c; }
    if ((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 4) actual = secs.at(-1);
    if (actual !== cat || !$("chips")?.querySelector(".chip.on")) marcarChip(actual);
  });
}, { passive: true });

function pintarChips() {
  const c = $("chipsList"); if (!c) return;
  c.innerHTML = ordenSecciones().map(k => `<button type="button" role="tab" class="chip ${k === cat && !busqueda ? "on" : ""}" data-c="${esc(k)}" style="${estiloCat(k)}">${metaCat(k).emoji} ${esc(k)}<small>${platosDe(k).length}</small></button>`).join("");
  c.querySelectorAll(".chip").forEach(b => b.onclick = () => irACategoria(b.dataset.c));

  /* Que todas las categorías se puedan alcanzar también con ratón: flechas y rueda */
  const izq = $("chipsIzq"), der = $("chipsDer");
  const paso = () => Math.max(160, c.clientWidth * 0.7);
  const flechas = () => {
    const max = c.scrollWidth - c.clientWidth;
    izq.classList.toggle("off", c.scrollLeft <= 2);
    der.classList.toggle("off", c.scrollLeft >= max - 2);
    $("chips").classList.toggle("sin-desborde", max <= 2);
  };
  izq.onclick = () => c.scrollBy({ left: -paso(), behavior: "smooth" });
  der.onclick = () => c.scrollBy({ left: paso(), behavior: "smooth" });
  c.onscroll = flechas;
  c.onwheel = e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && c.scrollWidth > c.clientWidth) { e.preventDefault(); c.scrollBy({ left: e.deltaY }); } };
  requestAnimationFrame(flechas);
}
window.addEventListener("resize", () => { if (vista === "carta" && $("chipsList")) $("chipsList").onscroll(); });

function bannerHTML(c) {
  const n = platosDe(c).length;
  const titulo = c === FAVORITOS ? "Tus favoritos" : c;
  const texto = c === FAVORITOS ? "Los platos que has marcado con el corazón." : NOTAS[c];
  return `
    <section class="cat-banner" style="${estiloCat(c)}">
      <span class="kicker">${n} ${n === 1 ? "plato" : "platos"}</span>
      <h3>${esc(titulo)}</h3>
      ${texto ? `<p>${esc(texto)}</p>` : ""}
      <span class="grande" aria-hidden="true">${metaCat(c).emoji}</span>
    </section>`;
}
function pintarLista() {
  const l = $("lista"); if (!l) return;
  if (cartaError) { l.innerHTML = `<div class="card vacio"><div class="gordo">🍕</div><h3>No se pudo cargar la carta</h3><p class="muted small">Comprueba la conexión y vuelve a abrir la app.</p></div>`; return; }
  if (!Object.keys(CARTA).length) { l.innerHTML = `<div class="card vacio"><p class="muted">Cargando carta…</p></div>`; return; }
  const q = norm(busqueda.trim());
  if (q) {
    const items = [];
    Object.entries(CARTA).forEach(([c, ps]) => ps.forEach(([n, p, d]) => { if (norm(n).includes(q) || norm(d).includes(q)) items.push([c, n, p, d]); }));
    l.innerHTML = items.length
      ? `<p class="small muted" style="margin:0">${items.length} ${items.length === 1 ? "resultado" : "resultados"}</p>` + items.map(([c, n, p, d]) => platoHTML(c, n, p, d, true)).join("")
      : `<div class="card vacio"><div class="gordo">🤔</div><h3>Nada por aquí</h3><p class="muted small">No hay platos con «${esc(busqueda)}».</p></div>`;
  } else {
    l.innerHTML = ordenSecciones().map(s => `
      <div class="seccion" id="${idSec(s)}">
        ${bannerHTML(s)}
        ${platosDe(s).map(([c, n, p, d]) => platoHTML(c, n, p, d, s === FAVORITOS)).join("")}
      </div>`).join("");
  }
  l.querySelectorAll("[data-add]").forEach(b => b.onclick = () => { anadir(b.dataset.c, b.dataset.n, +b.dataset.p); pintarLista(); });
  l.querySelectorAll("[data-step]").forEach(b => b.onclick = () => { cambiar(`${b.dataset.c}::${b.dataset.n}||`, +b.dataset.step); pintarLista(); });
  l.querySelectorAll("[data-extras]").forEach(b => b.onclick = () => modalPizza(b.dataset.c, b.dataset.n, +b.dataset.p));
  l.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => {
    const antes = ordenSecciones().length;
    alternarFav(b.dataset.c, b.dataset.n);
    const y = window.scrollY; pintarChips(); pintarLista();
    if (ordenSecciones().length !== antes) window.scrollTo(0, y); // la sección de favoritos aparece o desaparece arriba
    const nuevo = l.querySelector(`[data-fav][data-c="${CSS.escape(b.dataset.c)}"][data-n="${CSS.escape(b.dataset.n)}"]`);
    if (nuevo) nuevo.classList.add("pop");
  });
}
function platoHTML(c, n, p, d, conCat) {
  const q = qtySimple(c, n); const pizza = c === "Pizzas"; const fav = favs.has(claveFav(c, n));
  const a = `data-c="${esc(c)}" data-n="${esc(n)}" data-p="${p}"`;
  return `
    <article class="card plato">
      <div class="plato-img" style="${estiloCat(c)}"><span aria-hidden="true">${metaCat(c).emoji}</span>
        <button type="button" class="fav ${fav ? "on" : ""}" data-fav ${a} aria-pressed="${fav}" aria-label="${fav ? "Quitar de favoritos" : "Guardar en favoritos"}">${fav ? "♥" : "♡"}</button>
      </div>
      <div class="plato-cuerpo">
        <div class="plato-top">
          <div>${conCat ? `<span class="cat-tag">${esc(c)}</span>` : ""}<h4>${esc(n)}</h4>${d ? `<p>${esc(d)}</p>` : ""}</div>
          <span class="precio">${eur(p)}</span>
        </div>
        <div class="plato-acc">
          ${pizza ? `<button type="button" class="btn btn-sm" data-extras ${a}>+ Extras</button>` : "<span></span>"}
          ${q ? `<div class="qty"><button type="button" data-step="-1" ${a} aria-label="Quitar uno">−</button><span>${q}</span><button type="button" class="mas" data-step="1" ${a} aria-label="Añadir uno">+</button></div>`
              : `<button type="button" class="btn btn-sm btn-rojo" data-add ${a}>Añadir</button>`}
        </div>
      </div>
    </article>`;
}
function modalPizza(c, nombre, precio) {
  const sel = new Set();
  const pintar = (nota = "") => {
    abrirModal(`
      <div class="fila"><div><span class="kicker">Personalizar</span><h3>${esc(nombre)}</h3></div><button class="btn btn-sm" id="mX" type="button" aria-label="Cerrar">✕</button></div>
      <p class="small muted" style="margin:0">Base ${eur(precio)} · cada extra +${eur(PRECIO_EXTRA)}</p>
      <div class="extras" id="mEx">${EXTRAS_PIZZA.map(x => `<button type="button" data-x="${esc(x)}" class="${sel.has(x) ? "on" : ""}">${sel.has(x) ? "✓" : "+"} ${esc(x)}</button>`).join("")}</div>
      <label class="small" style="font-weight:800;display:grid;gap:6px">Nota para cocina (opcional)<input id="mNota" class="campo" maxlength="80" placeholder="Ej. sin cebolla, bien hecha…" value="${esc(nota)}"></label>
      <button class="btn btn-rojo" id="mOk" type="button">Añadir · ${eur(precio + sel.size * PRECIO_EXTRA)}</button>`);
    $("mX").onclick = cerrarModal;
    $("mEx").querySelectorAll("button").forEach(b => b.onclick = () => { const x = b.dataset.x; sel.has(x) ? sel.delete(x) : sel.add(x); pintar($("mNota").value); });
    $("mOk").onclick = () => { anadir(c, nombre, precio, [...sel], $("mNota").value); cerrarModal(); pintarLista(); };
  };
  pintar();
}

/* ---------- 10. SELLOS ---------- */
const GIROS = [-12, 8, -5, 14, -9, 6, -14, 10, -3, 12];
const selloSVG = () => `<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#sello"/></svg>`;
function tarjetaSellosHTML(n, premio, nuevosDesde = n) {
  const huecos = Array.from({ length: SELLOS_META }, (_, i) => {
    if (i < n) {
      const nuevo = i >= nuevosDesde;
      return `<div class="hueco lleno ${nuevo ? "nuevo" : ""}" style="--giro:${GIROS[i]}deg" aria-label="Sello ${i + 1}">${nuevo ? selloSVG().replace("<svg ", `<svg style="animation-delay:${((i - nuevosDesde) * 0.18).toFixed(2)}s" `) : selloSVG()}</div>`;
    }
    return i === SELLOS_META - 1 ? `<div class="hueco premio" aria-label="Premio">🎁</div>` : `<div class="hueco">${i + 1}</div>`;
  }).join("");
  return `
    <section class="tarjeta-sellos">
      <div class="ts-cab">
        <div><span class="kicker">Dayrona · desde 1992</span><h3>Tarjeta de sellos</h3></div>
        <div class="ts-num">${n}<small>/${SELLOS_META}</small></div>
      </div>
      <div class="rejilla">${huecos}</div>
      <p class="premio-txt">🎁 Al llegar a ${SELLOS_META}: <b>${premio ? esc(premio) : "premio por confirmar"}</b></p>
    </section>`;
}
function confetiHTML() {
  const colores = ["#ffc21a", "#ffffff", "#141414", "#1a9e4b", "#1f7ae0"];
  return `<div class="confeti" aria-hidden="true">${Array.from({ length: 26 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;background:${colores[i % colores.length]};animation-delay:${((i * 0.23) % 2.6).toFixed(2)}s"></i>`).join("")}</div>`;
}

function vSellos() {
  if (modoPersonal) return vPersonal();
  const u = usuarioActual();
  const geoOn = Storage.raw("geoOn") === "1";
  const premio = NEGOCIO.premioSellos;

  if (!u) {
    app.innerHTML = `
      <div class="vista">
        <div class="titulo-sec"><div><span class="kicker">Tarjeta de fidelidad</span><h2>Sellos</h2></div></div>
        ${tarjetaSellosHTML(0, premio)}
        <section class="card" style="display:grid;gap:12px">
          <h3>Consigue tu tarjeta</h3>
          <p class="muted small" style="margin:0">Crea tu cuenta para tener tu código personal. En cada pedido, el personal lo escanea y te pone un sello de Dayrona.</p>
          <button class="btn btn-rojo" id="irCuenta" type="button">Crear cuenta o entrar</button>
        </section>
        ${bloqueAvisoHTML(geoOn)}
        ${accesoPersonalHTML()}
      </div>`;
    $("irCuenta").onclick = () => ir("cuenta");
    enlazarAviso(); enlazarPersonal(); return;
  }

  const codigo = codigoCliente(u.email); const r = Sellos.de(codigo);
  const claveVistos = "dayrona_vistos_" + codigo;
  const vistos = Math.min(Number(Storage.raw(claveVistos)) || 0, r.sellos);
  Storage.setRaw(claveVistos, String(r.sellos));
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Tarjeta de fidelidad</span><h2>Sellos</h2></div></div>
      ${tarjetaSellosHTML(r.sellos, premio, vistos)}
      ${r.sellos >= SELLOS_META ? `
        <section class="card completa">${confetiHTML()}
          <h3>¡Tarjeta completa!</h3>
          <p class="small" style="margin:6px 0 0">Enseña tu código al personal para canjear el premio.</p>
        </section>` : ""}

      <section class="card qr-box">
        <span class="kicker">Tu código</span>
        <div class="qr">${qrSVG(codigo)}</div>
        <div class="codigo">${codigo}</div>
        <p class="small muted" style="margin:0">Enséñaselo al personal al hacer tu pedido. Un sello por pedido.</p>
      </section>

      <div class="stats">
        <div class="card stat"><b>${r.sellos}</b><span class="small">sellos ahora</span></div>
        <div class="card stat"><b>${r.premios}</b><span class="small">premios canjeados</span></div>
      </div>

      <section class="card">
        <h3>Historial</h3>
        ${r.historial.length
          ? `<ul class="historial">${r.historial.slice(0, 30).map(h => `<li class="${h.t === "canje" ? "canje" : ""}"><span>${h.t === "canje" ? "🎁 Premio canjeado" : "🔴 Sello de Dayrona"}</span><span class="muted">${fechaCorta(h.f)}</span></li>`).join("")}</ul>`
          : `<p class="small muted" style="margin:8px 0 0">Todavía no tienes sellos.</p>`}
      </section>

      ${bloqueAvisoHTML(geoOn)}
      ${accesoPersonalHTML()}
    </div>`;
  enlazarAviso(); enlazarPersonal();
}
function bloqueAvisoHTML(on) {
  return `
    <section class="card">
      <div class="fila"><div><h3>📍 Aviso al pasar cerca</h3><p class="small muted" id="geoEstado" style="margin:4px 0 0">${on ? `Te avisaremos cuando estés a ${RADIO_AVISO_M} m del local (una vez al día).` : `Actívalo y te avisamos cuando estés a ${RADIO_AVISO_M} m del local.`}</p></div>
        <button id="geoToggle" class="interruptor" role="switch" aria-checked="${on}" aria-label="Aviso por cercanía" type="button"></button></div>
    </section>`;
}
function enlazarAviso() {
  $("geoToggle").onclick = () => {
    if (Storage.raw("geoOn") === "1") { Storage.setRaw("geoOn", "0"); detenerGeo(); toast("Aviso por cercanía desactivado"); render(); }
    else activarGeo();
  };
}
const accesoPersonalHTML = () => `<button class="btn btn-plano btn-sm" id="btnPersonal" type="button" style="justify-self:center">🔒 Acceso personal de Dayrona</button>`;
function enlazarPersonal() { $("btnPersonal").onclick = pedirPIN; }

async function pedirPIN() {
  const guardado = Storage.raw("dayrona_pin_personal");
  const crear = !guardado;
  abrirModal(`
    <div class="fila"><h3>${crear ? "Crear PIN del personal" : "Acceso personal"}</h3><button class="btn btn-sm" id="mX" type="button" aria-label="Cerrar">✕</button></div>
    <p class="small muted" style="margin:0">${crear ? "Elige un PIN de 4 a 8 cifras. Solo debe saberlo el personal." : "Introduce el PIN del personal."}</p>
    <input id="pin" class="campo" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN">
    ${crear ? `<input id="pin2" class="campo" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="Repite el PIN">` : ""}
    <p id="pinErr" class="error hidden"></p>
    <button class="btn btn-rojo" id="pinOk" type="button">${crear ? "Guardar PIN" : "Entrar"}</button>`);
  $("mX").onclick = cerrarModal; $("pin").focus();
  const err = t => { $("pinErr").textContent = t; $("pinErr").classList.remove("hidden"); };
  $("pinOk").onclick = async () => {
    const p = $("pin").value.trim();
    if (!/^\d{4,8}$/.test(p)) return err("El PIN debe tener entre 4 y 8 cifras.");
    if (crear) {
      if (p !== $("pin2").value.trim()) return err("Los PIN no coinciden.");
      Storage.setRaw("dayrona_pin_personal", await hash("dayrona-pin:" + p));
    } else if (await hash("dayrona-pin:" + p) !== guardado) return err("PIN incorrecto.");
    cerrarModal(); modoPersonal = true; render();
  };
}

/* Panel del personal: escanear o teclear el código del cliente */
let clienteSel = null;
function vPersonal() {
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Solo personal</span><h2>Poner sellos</h2></div>
        <button class="btn btn-sm btn-negro" id="salirPersonal" type="button">Salir</button></div>
      <section class="card personal" style="display:grid;gap:12px">
        <button class="btn btn-amarillo" id="escanear" type="button">📷 Escanear código del cliente</button>
        <div id="zonaScan" class="hidden"><video id="video" class="scan" playsinline muted></video></div>
        <div style="display:grid;grid-template-columns:1fr auto;gap:8px">
          <input id="codigoManual" class="campo" placeholder="DAY-0000" autocomplete="off" autocapitalize="characters" aria-label="Código del cliente">
          <button class="btn btn-sm btn-amarillo" id="buscarCod" type="button">Buscar</button>
        </div>
        <p class="tiny muted" style="margin:0">Versión de prueba: los sellos se guardan en este dispositivo.</p>
      </section>
      <div id="fichaCliente" style="display:grid;gap:14px"></div>
    </div>`;
  $("salirPersonal").onclick = () => { modoPersonal = false; clienteSel = null; render(); };
  $("buscarCod").onclick = () => seleccionarCliente($("codigoManual").value);
  $("codigoManual").onkeydown = e => { if (e.key === "Enter") seleccionarCliente($("codigoManual").value); };
  $("escanear").onclick = iniciarEscaner;
  if (clienteSel) pintarFicha();
}
function seleccionarCliente(txt) {
  const c = String(txt || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!/^DAY-\d{4}$/.test(c)) return toast("Código no válido (formato DAY-0000)");
  clienteSel = c; detenerEscaner(); pintarFicha();
}
function pintarFicha(nuevosDesde) {
  const r = Sellos.de(clienteSel); const lleno = r.sellos >= SELLOS_META;
  $("fichaCliente").innerHTML = `
    <section class="card" style="display:grid;gap:12px">
      <div class="fila"><div><span class="kicker">Cliente</span><div class="codigo">${clienteSel}</div></div>
        <span class="pill">🎁 ${r.premios} ${r.premios === 1 ? "premio" : "premios"}</span></div>
      ${lleno
        ? `<button class="btn btn-verde" id="canjear" type="button">🎁 Canjear premio y reiniciar tarjeta</button>`
        : `<button class="btn btn-rojo" id="sumar" type="button">🔴 Poner sello (1 por pedido)</button>`}
    </section>
    ${tarjetaSellosHTML(r.sellos, NEGOCIO.premioSellos, nuevosDesde ?? r.sellos)}`;
  if ($("sumar")) $("sumar").onclick = () => {
    const res = Sellos.sumar(clienteSel); if (!res.ok) return toast(res.msg);
    toast(`Sello puesto · ${res.r.sellos}/${SELLOS_META}`); pintarFicha(res.r.sellos - 1);
  };
  if ($("canjear")) $("canjear").onclick = () => {
    abrirModal(`<h3>¿Canjear el premio?</h3><p class="small muted" style="margin:0">La tarjeta de ${clienteSel} volverá a cero.</p>
      <div class="fila-btn"><button class="btn" id="mNo" type="button">Cancelar</button><button class="btn btn-verde" id="mSi" type="button">Canjear</button></div>`);
    $("mNo").onclick = cerrarModal;
    $("mSi").onclick = () => { const res = Sellos.canjear(clienteSel); cerrarModal(); toast(res.ok ? "Premio canjeado · tarjeta a cero" : res.msg); pintarFicha(); };
  };
}

let streamScan = null, bucleScan = null;
async function iniciarEscaner() {
  if (!("BarcodeDetector" in window)) return toast("Este móvil no puede escanear aquí: teclea el código");
  if (!navigator.mediaDevices?.getUserMedia) return toast("No hay acceso a la cámara: teclea el código");
  try {
    const det = new BarcodeDetector({ formats: ["qr_code"] });
    streamScan = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = $("video"); v.srcObject = streamScan; await v.play(); $("zonaScan").classList.remove("hidden");
    const paso = async () => {
      if (!streamScan) return;
      try { const r = await det.detect(v); if (r.length) { seleccionarCliente(r[0].rawValue); return; } } catch (e) {}
      bucleScan = requestAnimationFrame(paso);
    };
    paso();
  } catch (e) { detenerEscaner(); toast("No se pudo abrir la cámara"); }
}
function detenerEscaner() {
  if (bucleScan) cancelAnimationFrame(bucleScan); bucleScan = null;
  if (streamScan) streamScan.getTracks().forEach(t => t.stop()); streamScan = null;
  const z = $("zonaScan"); if (z) z.classList.add("hidden");
}

/* ---------- 11. PEDIDO ---------- */
function vPedido() {
  if (!carrito.length) {
    const ult = Storage.get("dayrona_ultimo", null);
    app.innerHTML = `
      <div class="vista">
        <section class="card vacio"><div class="gordo">🛒</div><h3>Tu pedido está vacío</h3><p class="muted small" style="margin:0">Añade lo que te apetezca desde la carta.</p>
          <button class="btn btn-rojo" id="irC" type="button">Ver la carta</button></section>
        ${ult && ult.items?.length ? `
          <section class="card" style="display:grid;gap:12px">
            <div class="fila"><h3>🔁 Tu último pedido</h3><span class="tiny muted">${fechaCorta(ult.f)}</span></div>
            <p class="small" style="margin:0">${ult.items.map(it => `${it.qty}× ${esc(it.nombre)}`).join(" · ")}</p>
            <button class="btn btn-amarillo" id="repetir" type="button">Repetir este pedido</button>
          </section>` : ""}
      </div>`;
    $("irC").onclick = () => ir("carta");
    if ($("repetir")) $("repetir").onclick = () => {
      carrito = JSON.parse(JSON.stringify(ult.items)); Storage.setRaw("dayrona_nota", ult.nota || null);
      guardarCarrito(); toast("Pedido repetido"); vPedido();
    };
    return;
  }
  const nota = Storage.raw("dayrona_nota") || "";
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">${unidades()} ${unidades() === 1 ? "artículo" : "artículos"}</span><h2>Tu pedido</h2></div>
        <button class="btn btn-sm" id="vaciar" type="button">Vaciar</button></div>
      <section class="card" style="display:grid;gap:12px">
        ${carrito.map(it => `
          <div class="linea-pedido">
            <div><b>${metaCat(it.categoria).emoji} ${esc(it.nombre)}</b>
              ${it.extras.length ? `<div class="small" style="color:var(--verde);font-weight:700">+ ${esc(it.extras.join(", "))}</div>` : ""}
              ${it.nota ? `<div class="small muted">“${esc(it.nota)}”</div>` : ""}
              <div class="small" style="margin-top:4px"><b>${eur(it.precioUnitario * it.qty)}</b> <span class="muted">(${eur(it.precioUnitario)} ud.)</span></div></div>
            <div class="qty"><button type="button" data-k="${esc(it.clave)}" data-d="-1" aria-label="Quitar uno">−</button><span>${it.qty}</span><button type="button" class="mas" data-k="${esc(it.clave)}" data-d="1" aria-label="Añadir uno">+</button></div>
          </div>`).join("")}
        <div class="total"><span class="kicker">Total estimado</span><span class="precio">${eur(totalCarrito())}</span></div>
      </section>
      <label class="card small" style="display:grid;gap:6px;font-weight:800">Notas para cocina (opcional)
        <textarea id="nota" class="campo" rows="2" style="resize:none" placeholder="Ej. sin cebolla, para recoger a las 21:00…">${esc(nota)}</textarea></label>
      <a class="btn btn-rojo" id="llamarP" href="tel:${NEGOCIO.telefono}">📞 Llamar para pedir</a>
      <div class="fila-btn">
        <a class="btn btn-amarillo" id="webP" href="${NEGOCIO.pedidoOnline}" target="_blank" rel="noopener">🛍️ Pedir en su web</a>
        <button class="btn" id="copiarP" type="button">📋 Copiar pedido</button>
      </div>
      <p class="tiny muted" style="margin:0;text-align:center">En su web el pedido se hace de nuevo allí y se recoge en el local.</p>
    </div>`;
  app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { cambiar(b.dataset.k, +b.dataset.d); vPedido(); });
  $("nota").oninput = e => Storage.setRaw("dayrona_nota", e.target.value);
  $("llamarP").onclick = guardarUltimoPedido;
  $("webP").onclick = guardarUltimoPedido;
  $("copiarP").onclick = () => {
    const l = [`Pedido · ${NEGOCIO.nombre}`, "────────────",
      ...carrito.map(it => `• ${it.qty}x ${it.nombre} (${eur(it.precioUnitario * it.qty)})${it.extras.length ? `\n  + ${it.extras.join(", ")}` : ""}${it.nota ? `\n  Nota: ${it.nota}` : ""}`),
      "────────────", `Total estimado: ${eur(totalCarrito())}`];
    const n = $("nota").value.trim(); if (n) l.push(`Notas cocina: ${n}`);
    guardarUltimoPedido(); copiar(l.join("\n"), "Pedido copiado");
  };
  $("vaciar").onclick = () => {
    abrirModal(`<h3>¿Vaciar el pedido?</h3><p class="small muted" style="margin:0">Se quitarán todos los artículos.</p>
      <div class="fila-btn"><button class="btn" id="mNo" type="button">Cancelar</button><button class="btn btn-rojo" id="mSi" type="button">Vaciar</button></div>`);
    $("mNo").onclick = cerrarModal;
    $("mSi").onclick = () => { carrito = []; Storage.setRaw("dayrona_nota", null); guardarCarrito(); cerrarModal(); toast("Pedido vaciado"); vPedido(); };
  };
}

/* ---------- 12. EL LOCAL ---------- */
function vLocal() {
  const dHoy = new Date().getDay();
  const destino = `${NEGOCIO.lat},${NEGOCIO.lon}`;
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Águilas · Murcia</span><h2>El local</h2></div>${pillHTML("pillLocal")}</div>

      ${NEGOCIO.fotoLocal ? `<div class="foto-local"><img src="${esc(NEGOCIO.fotoLocal)}" alt="Fachada de ${esc(NEGOCIO.nombre)}" loading="lazy"></div>` : ""}

      <section class="card">
        <h3>🕖 Horario</h3>
        <table class="horario">${ORDEN_SEMANA.map(d => `<tr class="${d === dHoy ? "hoy" : ""} ${HORARIO[d] ? "" : "cerrado"}"><td>${DIAS[d]}${d === dHoy ? " · hoy" : ""}</td><td>${textoTramo(HORARIO[d])}</td></tr>`).join("")}</table>
      </section>

      <section class="card" style="display:grid;gap:14px">
        <div class="dato"><span class="dato-ico">📍</span><div><small>Dirección</small>${esc(NEGOCIO.direccion)}</div></div>
        <div class="mapa"><iframe title="Mapa de ${esc(NEGOCIO.nombre)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
          src="https://www.google.com/maps?q=${destino}&z=17&output=embed"></iframe></div>
        <div class="dato"><span class="dato-ico">📞</span><div><small>Teléfono</small><a href="tel:${NEGOCIO.telefono}" style="font-weight:800">${NEGOCIO.telefonoTexto}</a></div></div>
        <div class="dato"><span class="dato-ico">🌐</span><div><small>Web</small><a href="${NEGOCIO.web}" target="_blank" rel="noopener">${NEGOCIO.webTexto}</a></div></div>
      </section>

      <div class="fila-btn">
        <a class="btn btn-rojo" href="tel:${NEGOCIO.telefono}">📞 Llamar</a>
        <a class="btn btn-verde" href="https://www.google.com/maps/dir/?api=1&destination=${destino}" target="_blank" rel="noopener">🧭 Cómo llegar</a>
      </div>
      ${NEGOCIO.enlaceResenas
        ? `<a class="btn btn-amarillo" href="${esc(NEGOCIO.enlaceResenas)}" target="_blank" rel="noopener">⭐ Déjanos una reseña en Google</a>`
        : `<button class="btn btn-amarillo off" type="button" disabled>⭐ Reseña en Google (enlace pendiente)</button>`}

      <section class="card" style="display:grid;gap:12px">
        <h3>Síguenos</h3>
        <div class="redes">
          <a class="btn red ig" href="${NEGOCIO.instagram}" target="_blank" rel="noopener">📸 Instagram</a>
          <a class="btn red fb" href="${NEGOCIO.facebook}" target="_blank" rel="noopener">👍 Facebook</a>
        </div>
      </section>

      <section class="card compartir">
        <div class="qr">${qrSVG(urlInstalar())}</div>
        <div style="display:grid;gap:8px">
          <h3>Comparte la app</h3>
          <p class="small muted" style="margin:0">Que tus amigos escaneen el código o mándales el enlace.</p>
          <button class="btn btn-sm btn-negro" id="btnCompartir" type="button">📤 Compartir</button>
          ${esStandalone() ? "" : `<button class="btn btn-sm btn-amarillo" id="btnInstalarLocal" type="button">📲 Instalar</button>`}
        </div>
      </section>
    </div>`;
  $("btnCompartir").onclick = compartirApp;
  if ($("btnInstalarLocal")) $("btnInstalarLocal").onclick = instalarApp;
}

/* ---------- 13. MI CUENTA (login, café de cumpleaños) ---------- */
function vCuenta() {
  const u = usuarioActual(); if (!u) return vAcceso();
  const codigo = codigoCliente(u.email); const anio = hoy().y;
  const cumple = esCumple(u.fnac) || simularCumple; const canjeado = u.cafeCanjeado === anio;
  const dias = diasHastaCumple(u.fnac);
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Club Dayrona</span><h2>Mi cuenta</h2></div></div>
      <section class="card socio">
        <span class="kicker">Socio ${codigo}</span>
        <h3>${esc(u.nombre)}</h3>
        <p class="small muted" style="margin:2px 0 0">${esc(u.email)}</p>
        <p style="margin:12px 0 0"><span class="pill" style="color:var(--negro)">${cumple ? "🎂 ¡Hoy es tu cumpleaños!" : `⏳ Faltan ${dias} ${dias === 1 ? "día" : "días"} para tu cumpleaños`}</span></p>
      </section>

      ${cumple && !canjeado ? `
        <section class="card ticket" style="display:grid;gap:10px">
          <span class="kicker">Regalo de cumpleaños</span>
          <h3>¡Feliz cumpleaños, ${esc(u.nombre.split(" ")[0])}!</h3>
          <p style="margin:0;font-weight:800;color:var(--rojo)">1 café gratis</p>
          <p class="small" style="margin:0">Válido solo hoy (${new Date().toLocaleDateString("es-ES")}). Enséñaselo al personal antes de pulsar el botón.</p>
          <button class="btn btn-rojo" id="canjearCafe" type="button">Canjear café (solo camarero)</button>
        </section>` : cumple && canjeado ? `
        <section class="card" style="text-align:center;display:grid;gap:8px;justify-items:center">
          <span class="sello-ok">CANJEADO · ${anio}</span><p class="small muted" style="margin:0">Tu café de cumpleaños de este año ya está disfrutado.</p>
        </section>` : `
        <section class="card"><h3>🎂 Regalo de cumpleaños</h3><p class="small muted" style="margin:6px 0 0">El día de tu cumpleaños aparecerá aquí un café gratis (el 29 de febrero se celebra el 28 en años no bisiestos).</p></section>`}

      <details class="card demo">
        <summary>🧪 Modo demo · probar funciones</summary>
        <div style="display:grid;gap:10px;margin-top:12px">
          <div class="fila"><span class="small">Simular que hoy es mi cumpleaños</span><button id="simCumple" class="interruptor" role="switch" aria-checked="${simularCumple}" type="button" aria-label="Simular cumpleaños"></button></div>
          <button class="btn btn-sm" id="simProx" type="button">Simular que paso cerca del local</button>
          ${canjeado ? `<button class="btn btn-sm" id="resetCafe" type="button">Restablecer canje del café</button>` : ""}
        </div>
      </details>

      <button class="btn" id="salir" type="button">Cerrar sesión</button>
    </div>`;
  $("salir").onclick = () => { DB.setSesion(null); simularCumple = false; toast("Sesión cerrada"); render(); };
  $("simCumple").onclick = () => { simularCumple = !simularCumple; vCuenta(); };
  $("simProx").onclick = () => avisoCercania(true);
  if ($("resetCafe")) $("resetCafe").onclick = () => { const us = DB.usuarios(); us[u.email].cafeCanjeado = null; DB.guardar(us); vCuenta(); };
  if ($("canjearCafe")) $("canjearCafe").onclick = () => {
    abrirModal(`<h3>Confirmar canje</h3><p class="small muted" style="margin:0">Pulsa solo con el camarero delante. El café quedará marcado como usado este año.</p>
      <div class="fila-btn"><button class="btn" id="mNo" type="button">Cancelar</button><button class="btn btn-rojo" id="mSi" type="button">Confirmar</button></div>`);
    $("mNo").onclick = cerrarModal;
    $("mSi").onclick = () => { const us = DB.usuarios(); us[u.email].cafeCanjeado = anio; DB.guardar(us); cerrarModal(); toast("Café canjeado"); vCuenta(); };
  };
}
function vAcceso() {
  const reg = modoAcceso === "registro";
  app.innerHTML = `
    <div class="vista">
      <div class="titulo-sec"><div><span class="kicker">Club Dayrona</span><h2>Mi cuenta</h2></div></div>
      <section class="card" style="display:grid;gap:14px">
        <div class="seg"><button type="button" id="tLog" class="${reg ? "" : "on"}">Entrar</button><button type="button" id="tReg" class="${reg ? "on" : ""}">Crear cuenta</button></div>
        <form id="fAcc" class="form" novalidate>
          ${reg ? `<label>Nombre<input name="nombre" class="campo" autocomplete="name" required></label>` : ""}
          <label>Correo electrónico<input name="email" type="email" class="campo" autocomplete="email" required></label>
          <label>Contraseña (mín. 6)<input name="pass" type="password" class="campo" autocomplete="${reg ? "new-password" : "current-password"}" minlength="6" required></label>
          ${reg ? `<label>Fecha de nacimiento<input name="fnac" type="date" class="campo" max="${new Date().toISOString().slice(0, 10)}" required></label>` : ""}
          <p id="err" class="error hidden"></p>
          <button class="btn btn-rojo" type="submit">${reg ? "Crear mi cuenta" : "Entrar"}</button>
        </form>
        <button class="btn btn-amarillo btn-sm" id="demo" type="button" style="width:100%">Entrar con cuenta demo</button>
      </section>
    </div>`;
  $("tLog").onclick = () => { modoAcceso = "login"; vAcceso(); };
  $("tReg").onclick = () => { modoAcceso = "registro"; vAcceso(); };
  $("demo").onclick = async () => {
    const em = "lucia.martinez@clubdayrona.es"; const us = DB.usuarios();
    if (!us[em]) { us[em] = { nombre: "Lucía Martínez", pass: await hash("dayrona1992"), fnac: "1994-06-18", cafeCanjeado: null }; DB.guardar(us); }
    DB.setSesion(em); toast("Bienvenida, Lucía"); render();
  };
  $("fAcc").onsubmit = async e => {
    e.preventDefault();
    const err = t => { $("err").textContent = t; $("err").classList.remove("hidden"); };
    const f = Object.fromEntries(new FormData(e.target));
    const email = (f.email || "").trim().toLowerCase(); const pass = f.pass || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Introduce un correo válido.");
    if (pass.length < 6) return err("La contraseña debe tener al menos 6 caracteres.");
    const us = DB.usuarios(); const h = await hash(pass);
    if (reg) {
      const nombre = (f.nombre || "").trim();
      if (nombre.length < 2) return err("Introduce tu nombre.");
      if (!f.fnac) return err("Indica tu fecha de nacimiento.");
      if (us[email]) return err("Ese correo ya está registrado. Entra con él.");
      us[email] = { nombre, pass: h, fnac: f.fnac, cafeCanjeado: null };
    } else if (!us[email] || us[email].pass !== h) return err("Correo o contraseña incorrectos.");
    DB.guardar(us); DB.setSesion(email); toast(reg ? "Cuenta creada" : "Sesión iniciada"); render();
  };
}

/* ---------- 14. AVISO POR CERCANÍA (100 m) ---------- */
let watchId = null;
function distM(a, b, c, d) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function activarGeo() {
  if (!("geolocation" in navigator)) return toast("Este móvil no permite la ubicación");
  if ("Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) {} }
  Storage.setRaw("geoOn", "1"); iniciarGeo(); toast("Aviso por cercanía activado"); render();
}
function iniciarGeo() {
  if (watchId !== null || !("geolocation" in navigator)) return;
  watchId = navigator.geolocation.watchPosition(p => {
    const d = distM(p.coords.latitude, p.coords.longitude, NEGOCIO.lat, NEGOCIO.lon);
    if (d <= RADIO_AVISO_M && Storage.raw("ultimoAviso") !== claveHoy()) { Storage.setRaw("ultimoAviso", claveHoy()); avisoCercania(false); }
  }, e => { const el = $("geoEstado"); if (el) el.textContent = "No se pudo obtener tu ubicación: " + e.message; },
  { enableHighAccuracy: true, maximumAge: 30000, timeout: 30000 });
}
function detenerGeo() { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; }
async function avisoCercania(simulado) {
  const titulo = "Dayrona";
  banner(titulo, AVISO_TEXTO);
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) reg.showNotification(titulo, { body: AVISO_TEXTO, icon: "icons/icon-192.png", badge: "icons/favicon-48.png", tag: simulado ? "cerca-sim" : "cerca" });
      else new Notification(titulo, { body: AVISO_TEXTO, icon: "icons/icon-192.png" });
    }
  } catch (e) {}
}

/* ---------- 15. ARRANQUE ---------- */
async function cargarCarta() {
  try {
    const r = await fetch("carta.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); NOTAS = j._notas || {}; delete j._fuente; delete j._notas; CARTA = j; cartaError = false;
  } catch (e) { cartaError = true; }
  if (vista === "carta" || vista === "inicio") render();
}

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
const fijarAltoCabecera = () => document.documentElement.style.setProperty("--top-h", document.querySelector(".top").offsetHeight + "px");
fijarAltoCabecera(); window.addEventListener("resize", fijarAltoCabecera);
if (Storage.raw("geoOn") === "1") iniciarGeo();
setInterval(refrescarEstado, 30000); // abierto/cerrado y cuenta atrás al día
if (location.hash === "#instalar") { // viene de instalar.html en iPhone: dejar la dirección limpia y enseñar los pasos
  history.replaceState(null, "", location.pathname + location.search);
  setTimeout(modalInstalar, 500);
}
render();
cargarCarta();
