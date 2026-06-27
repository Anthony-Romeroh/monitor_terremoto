# 🇻🇪 Alerta Sísmica Venezuela

Monitor de sismos en tiempo real para Venezuela con notificaciones push del navegador.

## Características

- **Mapa interactivo** con epicentros en tiempo real (Leaflet + CartoDB Dark)
- **Notificaciones push** del navegador — funciona con la pestaña cerrada
- **Datos USGS vía CDN** — usa feeds pre-built cacheados globalmente (no la API query), soporta miles de usuarios simultáneos sin rate-limit
- **Filtros** por magnitud mínima y período (24h, 7d, 30d)
- **Alerta sonora** cuando se detecta un nuevo sismo
- **Responsive** — funciona en escritorio y móvil

## Formato de notificación

```
⚠ Alerta (MODERADO) temblor de 5.2 escala Richter
📍 15 km SW of Morón, Venezuela
```

Severidades: `MENOR` · `LEVE` · `MODERADO` · `FUERTE` · `MAYOR`

## Deploy en GitHub Pages

1. Crea un repositorio en GitHub
2. Sube `index.html` y `sw.js` a la raíz
3. Ve a **Settings → Pages → Source: main branch**
4. Tu sitio estará en `https://tu-usuario.github.io/tu-repo/`

> **Importante:** `sw.js` debe estar en la raíz del sitio (mismo nivel que `index.html`). Si lo pones en una subcarpeta, el Service Worker no podrá interceptar las notificaciones.

## Cómo funciona

- La página principal (`index.html`) consulta la API del USGS cada 60s y muestra los sismos en el mapa
- El Service Worker (`sw.js`) también consulta la API cada 60s de forma independiente
- Cuando se detecta un sismo nuevo (≥ 3.0), se envía una notificación push
- Al hacer clic en la notificación, se abre la página del evento en USGS

## Fuente de datos

[USGS Earthquake Hazards Program](https://earthquake.usgs.gov/) — feeds CDN pre-built, actualizados cada minuto.

Usa los feeds estáticos (`/feed/v1.0/summary/all_day.geojson`, `all_week.geojson`, `all_month.geojson`) en vez de la API query (`/fdsnws/event/1/query`). Estos feeds están cacheados en CDN global, soportan mucho más tráfico y no aplican rate-limit por IP.

El filtrado por coordenadas de Venezuela se hace client-side en el navegador.

Cobertura: Lat 0.5° – 13.0°N, Lon 59.5° – 73.5°W (Venezuela y zonas adyacentes).

## Escalabilidad

| Componente | Límite | Notas |
|---|---|---|
| GitHub Pages | ~100 GB/mes (~3M cargas) | CDN global, muy generoso |
| USGS CDN Feeds | Sin rate-limit por IP | Archivos estáticos cacheados |
| Navegador | Corre 100% local | Cada usuario es independiente |

**Miles de usuarios simultáneos sin problema.** No hay servidor central — cada navegador consulta el feed y filtra localmente.

## Licencia

MIT
