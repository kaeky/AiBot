# Quick Start - Kick Implementation

**Objetivo HOY:** Instalar FFmpeg, inicializar proyecto, y crear PoC para validar que podemos capturar streams de Kick.

---

## Paso 1: Instalar FFmpeg (10 minutos)

### Opción A: Winget (Recomendado - Windows 10/11)

```bash
winget install ffmpeg
```

### Opción B: Manual

1. Descargar: https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip
2. Extraer a `C:\ffmpeg`
3. Añadir a PATH:
   - Buscar "variables de entorno" en Windows
   - Editar Path del usuario
   - Añadir `C:\ffmpeg\bin`
   - Abrir nueva terminal

### Verificar instalación

```bash
ffmpeg -version
```

**Deberías ver:** `ffmpeg version ...`

---

## Paso 2: Inicializar Proyecto (5 minutos)

```bash
cd T:\Workspace\AiBot

# Crear estructura de carpetas
mkdir src\core src\detection src\capture src\processing tests config data\buffers data\clips logs scripts

# Inicializar npm
npm init -y

# Instalar dependencias para Kick
npm install axios cheerio dotenv js-yaml pino pino-pretty

# Instalar dependencias de desarrollo
npm install -D typescript @types/node @types/cheerio eslint prettier

# Inicializar TypeScript
npx tsc --init
```

---

## Paso 3: Configurar TypeScript (2 minutos)

Edita `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## Paso 4: Crear PoC para Kick API (15 minutos)

### Archivo 1: `src/test-kick-api.ts`

```typescript
import axios from 'axios';

interface KickStreamData {
  isLive: boolean;
  hlsUrl?: string;
  title?: string;
  viewers?: number;
  channelId?: string;
}

async function getKickStreamData(channelName: string): Promise<KickStreamData> {
  try {
    console.log(`Fetching data for channel: ${channelName}`);

    const response = await axios.get(
      `https://kick.com/api/v2/channels/${channelName}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      }
    );

    const data = response.data;
    console.log('Channel data:', JSON.stringify(data, null, 2));

    // Verificar si hay stream en vivo
    if (data.livestream && data.livestream.playback_url) {
      return {
        isLive: true,
        hlsUrl: data.livestream.playback_url,
        title: data.livestream.session_title,
        viewers: data.livestream.viewer_count || 0,
        channelId: data.chatroom?.id
      };
    }

    return { isLive: false };

  } catch (error: any) {
    console.error('Error fetching Kick data:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    throw error;
  }
}

// Test principal
async function main() {
  // REEMPLAZA CON TU CANAL DE KICK
  const channelName = 'TU_CANAL_AQUI';

  console.log('=== Kick API Test ===\n');

  try {
    const streamData = await getKickStreamData(channelName);

    console.log('\n=== Results ===');
    console.log('Is Live:', streamData.isLive);

    if (streamData.isLive) {
      console.log('Title:', streamData.title);
      console.log('Viewers:', streamData.viewers);
      console.log('HLS URL:', streamData.hlsUrl);
      console.log('Chat Room ID:', streamData.channelId);

      console.log('\n✅ SUCCESS: Stream is live and HLS URL obtained!');
      console.log('\nNext step: Test capturing video with FFmpeg');
      console.log(`ffmpeg -i "${streamData.hlsUrl}" -c copy -t 60 test.mp4`);
    } else {
      console.log('\n⚠️  Channel is offline');
      console.log('Start a stream on your Kick channel and run this again');
    }

  } catch (error) {
    console.error('\n❌ FAILED: Could not get stream data');
  }
}

main();
```

### Actualizar `package.json`

Añade scripts:

```json
{
  "scripts": {
    "build": "tsc",
    "test:kick": "tsc && node dist/test-kick-api.js",
    "dev": "tsc --watch"
  }
}
```

---

## Paso 5: Probar PoC (5 minutos)

### 1. Edita el archivo y pon tu canal

```typescript
const channelName = 'TU_CANAL_DE_KICK'; // Reemplaza esto
```

### 2. Ejecuta el test

```bash
npm run test:kick
```

### 3. Resultados Esperados

**Si el canal está OFFLINE:**
```
Is Live: false
⚠️ Channel is offline
```

**Si el canal está ONLINE:**
```
Is Live: true
Title: Mi Stream
Viewers: 5
HLS URL: https://...m3u8
✅ SUCCESS: Stream is live and HLS URL obtained!
```

---

## Paso 6: Probar Captura con FFmpeg (SI STREAM ESTÁ ONLINE)

Si obtuviste el HLS URL, prueba capturar video:

```bash
# Capturar 60 segundos de stream
ffmpeg -i "PEGA_URL_AQUI" -c copy -t 60 test.mp4
```

**Deberías obtener:** Archivo `test.mp4` con 60 segundos de tu stream.

---

## Troubleshooting

### Error: "Cannot find module 'axios'"
```bash
npm install
```

### Error: "tsc: command not found"
```bash
npm install -g typescript
```

### Error 404 al llamar API de Kick
- Verifica que el nombre del canal sea correcto
- Intenta visitar https://kick.com/TU_CANAL en el navegador

### FFmpeg no funciona
- Verifica instalación: `ffmpeg -version`
- Reinicia terminal después de añadir a PATH

### API de Kick devuelve error 403/429
- Kick está bloqueando requests
- Espera 5 minutos y vuelve a intentar
- Considera usar Puppeteer (más lento pero más confiable)

---

## Siguiente Paso

### Si PoC funciona (API devuelve HLS URL):
✅ **Continuar con implementación completa**
- Crear StreamDetector
- Crear HLSFetcher
- Crear BufferManager

### Si PoC falla (API no funciona):
⚠️ **Opción A:** Implementar con Puppeteer (más robusto)
⚠️ **Opción B:** Pivotar a Twitch (más estable)

---

## Checklist Pre-Desarrollo

- [ ] FFmpeg instalado y funcionando
- [ ] Proyecto inicializado (npm, TypeScript)
- [ ] PoC de Kick API funciona
- [ ] HLS URL obtenido exitosamente
- [ ] (Opcional) Test de captura con FFmpeg exitoso

**Una vez completado este checklist, estás listo para empezar el desarrollo real del MVP.**

---

## Próxima Sesión

Si todo funciona, crearemos:
1. **StreamDetector** - Polling automático para detectar stream online/offline
2. **HLSFetcher** - Captura continua de segmentos .ts
3. **BufferManager** - Gestión de buffer circular

**Timeline:** 1-2 días para cada componente

---

**¿Listo? Ejecuta estos comandos y reporta los resultados:**

```bash
# 1. Verificar FFmpeg
ffmpeg -version

# 2. Inicializar proyecto (si no lo has hecho)
npm init -y
npm install axios cheerio dotenv js-yaml pino pino-pretty
npm install -D typescript @types/node @types/cheerio

# 3. Crear archivo de test
# (Copiar código de src/test-kick-api.ts)

# 4. Ejecutar test
npm run test:kick
```

**Comparte los resultados y continuamos.**
