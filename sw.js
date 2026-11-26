/* Service worker de Dayrona: la app funciona sin conexión.
   Sube la versión cuando cambies archivos para que los móviles se actualicen. */
const VERSION = "dayrona-v6";
const BASICOS = [
  "./", "./index.html", "./instalar.html", "./styles.css", "./app.js", "./carta.json", "./manifest.webmanifest",
  "./img/logo-dayrona-blanco.svg", "./img/fondo-portada.jpg", "./img/fachada-pizzeria.jpg", "./img/emblema-rojo.svg",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/favicon-48.png", "./icons/apple-touch-icon.png",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Red primero (para tener siempre la carta y la app al día) y, sin conexión, lo guardado. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.includes("google.com")) return; // mapa: siempre en línea
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok || res.type === "opaque") { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});

/* Al tocar la notificación, abre la app en Sellos */
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./index.html#sellos")));
});
