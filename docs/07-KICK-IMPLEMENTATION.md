# Implementación para Kick - Guía Técnica

## Fecha: 2026-01-03
## Estado: PLAN AJUSTADO PARA KICK

---

## Diferencias Clave vs Twitch

| Aspecto | Twitch | Kick |
|---------|--------|------|
| API oficial | ✅ Sí (Helix API) | ❌ No |
| Documentación | ✅ Completa | ❌ Ninguna |
| Detección de streams | API polling | ⚠️ Web scraping |
| Chat | IRC oficial | ⚠️ WebSocket scraping |
| HLS playlist | API provee URL | ⚠️ Scraping HTML |
| Estabilidad | Alta | Media-Baja |
| Riesgo de cambios | Bajo | **ALTO** |

---

## Riesgos Adicionales con Kick

### 🔴 CRÍTICOS

1. **No hay API oficial**
   - Todo es scraping de web/WebSocket
   - Cambios en HTML rompen el sistema
   - Posible violación de ToS

2. **Anti-bot measures**
   - Cloudflare protection
   - Rate limiting agresivo
   - IPs bloqueadas sin aviso

3. **Inestabilidad de plataforma**
   - Kick es relativamente nueva
   - Arquitectura puede cambiar
   - Menos documentación comunitaria

### 🟡 MEDIOS

4. **Chat via WebSocket no oficial**
   - Requiere reverse engineering
   - Formato puede cambiar
   - Conexión puede caer

5. **HLS URLs dinámicas**
   - URLs cambian frecuentemente
   - Tokens de autenticación
   - Geolocalización

---

## Approach Técnico para Kick

### 1. Stream Detection

**Método:** Web scraping del canal

**URL:** `https://kick.com/[channel_name]`

**Estrategia:**
1. Hacer request HTTP a la página del canal
2. Parsear HTML para detectar si stream está online
3. Buscar indicadores:
   - Badge "LIVE"
   - Player de video presente
   - Metadata del stream

**Librerías:**
```bash
npm install axios cheerio puppeteer
```

**Código base:**
```typescript
import axios from 'axios';
import * as cheerio from 'cheerio';

async function isStreamOnline(channelName: string): Promise<boolean> {
  const url = `https://kick.com/${channelName}`;
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  const $ = cheerio.load(response.data);

  // Buscar badge LIVE o player activo
  const isLive = $('.live-badge').length > 0 ||
                 $('[data-playback-id]').length > 0;

  return isLive;
}
```

**Alternativa (más robusta):**
Usar Puppeteer para renderizar JavaScript:
```typescript
import puppeteer from 'puppeteer';

async function isStreamOnline(channelName: string): Promise<boolean> {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto(`https://kick.com/${channelName}`);
  await page.waitForTimeout(2000); // Esperar carga

  const isLive = await page.evaluate(() => {
    return document.querySelector('.live-badge') !== null;
  });

  await browser.close();
  return isLive;
}
```

**Frecuencia de polling:** Cada 90-120s (evitar rate limits)

---

### 2. Obtener HLS Playlist

**Método:** Interceptar network requests o parsear página

**Opción A: Scraping HTML**
```typescript
async function getHLSUrl(channelName: string): Promise<string | null> {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  // Interceptar requests
  let playlistUrl: string | null = null;

  page.on('request', request => {
    const url = request.url();
    if (url.includes('.m3u8')) {
      playlistUrl = url;
    }
  });

  await page.goto(`https://kick.com/${channelName}`);
  await page.waitForTimeout(5000); // Esperar que cargue player

  await browser.close();
  return playlistUrl;
}
```

**Opción B: API no oficial de Kick**
Kick tiene endpoints no documentados:

```typescript
// NOTA: Esto puede cambiar en cualquier momento
async function getKickStreamData(channelName: string) {
  const response = await axios.get(
    `https://kick.com/api/v2/channels/${channelName}`
  );

  const data = response.data;

  if (data.livestream && data.livestream.playback_url) {
    return {
      isLive: true,
      hlsUrl: data.livestream.playback_url,
      title: data.livestream.session_title,
      viewers: data.livestream.viewer_count
    };
  }

  return { isLive: false };
}
```

**Recomendación:** Empezar con Opción B (API no oficial), con fallback a Opción A si falla.

---

### 3. Chat de Kick

**Método:** WebSocket (Pusher)

Kick usa Pusher para chat en tiempo real.

**Endpoint:** `wss://ws-us2.pusher.com/app/...`

**Librerías:**
```bash
npm install pusher-js ws
```

**Código base:**
```typescript
import Pusher from 'pusher-js';

async function connectToKickChat(channelId: string) {
  // Obtener credenciales de Pusher desde la página
  const channelData = await getKickStreamData(channelName);

  const pusher = new Pusher('eb1d5f283081a78b932c', {
    cluster: 'us2',
    wsHost: 'ws-us2.pusher.com',
    forceTLS: true
  });

  const channel = pusher.subscribe(`chatrooms.${channelId}.v2`);

  channel.bind('App\\Events\\ChatMessageEvent', (data: any) => {
    console.log('Message:', data.content);
    console.log('User:', data.sender.username);
    // Procesar mensaje
  });

  return pusher;
}
```

**Nota:** App Key de Pusher puede cambiar. Necesita scraping de la página para obtenerla dinámicamente.

---

### 4. HLS Capture (Igual que Twitch)

Una vez tengas la URL del playlist .m3u8, el proceso es idéntico:

```bash
ffmpeg -i "https://playlist.m3u8" -c copy -f segment -segment_time 2 output_%03d.ts
```

---

## Implementación Recomendada (MVP Kick)

### Arquitectura Ajustada

```
[ Kick Channel ]
        ↓
[ StreamDetector ]
   (API no oficial + scraping fallback)
        ↓
[ HLS URL Extractor ]
   (Puppeteer si es necesario)
        ↓
[ HLS Fetcher ] (FFmpeg)
        ↓
[ Buffer Manager ]
        ↓
[ Audio Analyzer ]   [ Chat Analyzer ]
                     (Pusher WebSocket)
        ↓               ↓
        [ Event Correlator ]
                ↓
        [ Clip Generator ]
```

### Componentes Específicos para Kick

**1. KickAPIClient** (nuevo)
```typescript
class KickAPIClient {
  async getChannelData(channelName: string)
  async isStreamLive(channelName: string): Promise<boolean>
  async getHLSUrl(channelName: string): Promise<string | null>
  async getChatRoomId(channelName: string): Promise<string>
}
```

**2. KickChatAnalyzer** (adaptado)
```typescript
class KickChatAnalyzer {
  private pusher: Pusher;

  async connect(channelId: string)
  on('message', callback)
  getMessagesPerSecond(): number
}
```

---

## Dependencias Adicionales para Kick

```json
{
  "dependencies": {
    "axios": "^1.6.0",
    "cheerio": "^1.0.0-rc.12",
    "puppeteer": "^21.0.0",
    "pusher-js": "^8.4.0",
    "ws": "^8.14.0",
    "dotenv": "^16.3.0",
    "js-yaml": "^4.1.0",
    "pino": "^8.16.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "@types/node": "^20.0.0",
    "@types/cheerio": "^0.22.0",
    "@types/ws": "^8.5.0"
  }
}
```

---

## Plan de Fallback

### Si API no oficial de Kick cambia:

**Plan A:** Usar Puppeteer full (más lento, más recursos)
**Plan B:** Notificación manual de cuando stream inicia
**Plan C:** Pivotar a Twitch

### Si WebSocket de chat cambia:

**Plan A:** Solo audio analysis (ignorar chat)
**Plan B:** Scraping de chat via polling HTML (menos real-time)

### Si Kick bloquea IPs:

**Plan A:** Rotar User-Agents
**Plan B:** Proxies rotativos
**Plan C:** VPN

---

## Configuración para Kick

**config/config.yml:**
```yaml
kick:
  channel_name: "tu_canal"
  poll_interval: 90 # segundos (más conservador que Twitch)

  api:
    base_url: "https://kick.com/api/v2"
    timeout: 10000 # ms
    retry_attempts: 3

  scraping:
    use_puppeteer: false # true si API falla
    puppeteer_headless: true
    user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"

  chat:
    pusher_app_key: "eb1d5f283081a78b932c" # puede cambiar
    cluster: "us2"

capture:
  buffer_duration: 600
  segment_duration: 2
  quality: "best"

detection:
  audio:
    enabled: true
    threshold_db: -20

  chat:
    enabled: true
    threshold_multiplier: 2.0

  correlation:
    time_window: 5
    min_score: 0.6

clip:
  pre_roll: 10
  post_roll: 20
  min_duration: 20
  max_duration: 45

storage:
  base_path: "./data"
  retention_days: 7

logging:
  level: "info"
  file: "./logs/app.log"
```

---

## Riesgos y Mitigaciones

| Riesgo | Probabilidad | Mitigación |
|--------|--------------|------------|
| API no oficial cambia | ALTA | Puppeteer fallback, monitoreo proactivo |
| IP bloqueada | MEDIA | Rate limiting conservador, User-Agent rotation |
| Chat WebSocket cambia | ALTA | Solo audio analysis como fallback |
| Violación de ToS Kick | BAJA | Solo canales propios, no scraping agresivo |
| Formato HLS cambia | BAJA | FFmpeg es flexible, adaptación rápida |

---

## Validación Técnica Inicial (Esta Semana)

### PoC mínimo para Kick:

**Día 1:** Verificar API no oficial funciona
```typescript
// test-kick-api.ts
const channelData = await getKickStreamData('tu_canal');
console.log(channelData);
```

**Día 2:** Obtener HLS URL cuando stream esté online
```typescript
const hlsUrl = await getHLSUrl('tu_canal');
console.log('HLS URL:', hlsUrl);
```

**Día 3:** Capturar 5 min de stream con FFmpeg
```bash
ffmpeg -i "HLS_URL" -c copy -t 300 test.mp4
```

**Día 4-5:** Conectar a chat y recibir mensajes
```typescript
const pusher = await connectToKickChat(channelId);
// Loggear mensajes por 10 min
```

**Criterio de éxito PoC:**
- ✅ API no oficial funciona
- ✅ HLS URL obtenida exitosamente
- ✅ 5 min de video capturado
- ✅ Chat conectado y recibiendo mensajes

**Si falla:** Considerar pivotar a Twitch o usar approach con Puppeteer.

---

## Recomendación Final para Kick

**Kick es viable PERO más arriesgado que Twitch.**

**Ventajas:**
- Menos competencia en el ecosistema Kick
- Comunidad más nueva, menos herramientas
- Oportunidad de ser early mover

**Desventajas:**
- No hay API oficial (todo es frágil)
- Puede romperse en cualquier momento
- Menos documentación comunitaria
- Posible violación de ToS

**Mi recomendación:**
1. Hacer PoC de 3-5 días con Kick
2. Si funciona bien, continuar
3. Si es muy inestable, pivotar a Twitch
4. Largo plazo: Soportar ambas plataformas

---

## Próximo Paso

Instalar FFmpeg y crear PoC de Kick API no oficial.

**¿Listo para instalar FFmpeg y crear el primer test?**
