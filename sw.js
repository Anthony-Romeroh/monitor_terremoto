// sw.js — Service Worker para Alerta Sísmica Venezuela
const CACHE_NAME = 'sismos-ve-v1';
const BOUNDS = { minlat: 0.5, maxlat: 13.0, minlon: -73.5, maxlon: -59.5 };
const CHECK_INTERVAL = 60000; // 60s

let seenIds = new Set();
let minMag = 3.0; // solo notificar >= 3.0

function severity(mag) {
  if (mag >= 7.0) return 'MAYOR';
  if (mag >= 6.0) return 'FUERTE';
  if (mag >= 5.0) return 'MODERADO';
  if (mag >= 4.0) return 'LEVE';
  return 'MENOR';
}

function isInVenezuela(f) {
  const [lng, lat] = f.geometry.coordinates;
  return lat >= BOUNDS.minlat && lat <= BOUNDS.maxlat
      && lng >= BOUNDS.minlon && lng <= BOUNDS.maxlon;
}

async function checkQuakes() {
  try {
    const url = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson';
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    const features = (data.features || []).filter(f =>
      isInVenezuela(f) && f.properties.mag >= minMag
    );

    for (const q of features) {
      if (seenIds.has(q.id)) continue;
      seenIds.add(q.id);

      const mag = q.properties.mag;
      const place = q.properties.place || 'Venezuela';
      const sev = severity(mag);
      const usgsUrl = q.properties.url;

      await self.registration.showNotification(
        `⚠ Alerta (${sev}) temblor de ${mag.toFixed(1)} escala Richter`,
        {
          body: `📍 ${place}`,
          icon: 'data:image/svg+xml,' + encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="30" fill="${mag>=6?'%23DC2626':mag>=5?'%23EA580C':mag>=4?'%23D97706':'%232563EB'}"/>
              <text x="32" y="38" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="bold" font-size="22">${mag.toFixed(1)}</text>
            </svg>`
          ),
          badge: 'data:image/svg+xml,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="%23DC2626"/></svg>'
          ),
          tag: q.id,
          renotify: true,
          vibrate: [200, 100, 200, 100, 200],
          data: { url: usgsUrl },
          requireInteraction: mag >= 5.0,
        }
      );
    }

    // Limpar IDs antigos (manter só últimos 200)
    if (seenIds.size > 200) {
      const arr = [...seenIds];
      seenIds = new Set(arr.slice(-100));
    }
  } catch (e) {
    // silencioso - tentará de novo no próximo intervalo
  }
}

// ── Eventos do Service Worker ──

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
  // Iniciar polling
  checkQuakes();
  setInterval(checkQuakes, CHECK_INTERVAL);
});

// Ao clicar na notificação, abrir USGS
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(clients => {
      for (const c of clients) {
        if (c.url.includes('alerta') && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});

// Receber config do main thread
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SET_MIN_MAG') {
    minMag = e.data.value;
  }
  if (e.data?.type === 'FORCE_CHECK') {
    checkQuakes();
  }
});
