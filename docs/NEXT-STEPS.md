# Próximos Pasos - Iniciar Desarrollo

## Estado Actual: LISTO PARA COMENZAR ✅

Has completado la fase de Discovery y Planning. Todos los documentos estratégicos están listos.

---

## Fase Completada: Discovery & Planning

### ✅ Documentos Creados

1. **00-STRATEGIC-QUESTIONS.md** - Preguntas estratégicas respondidas
2. **01-TECHNICAL-SPEC.md** - Especificación técnica inicial
3. **02-VIABILITY-ANALYSIS.md** - Análisis de viabilidad (APROBADO)
4. **03-LEGAL-COMPLIANCE.md** - Cumplimiento legal y ToS
5. **04-ROADMAP.md** - Roadmap completo de 4 fases (22-30 semanas)
6. **05-MONETIZATION-STRATEGY.md** - Estrategia de monetización SaaS
7. **06-MVP-SCOPE.md** - Definición exacta del MVP (8 semanas)

### ✅ Decisiones Tomadas

- **Modelo de negocio:** SaaS + Canales propios
- **Alcance MVP:** 1 stream Twitch, detección + clips crudos (NO edición, NO publicación automática)
- **Timeline:** 8 semanas para MVP funcional
- **Validación:** Usuario beta real durante 1 semana

---

## Próxima Fase: Setup del Proyecto

### Paso 1: Inicializar Repositorio (HOY)

**Acciones:**
1. Crear estructura de carpetas del proyecto
2. Inicializar npm/package.json
3. Setup TypeScript
4. Configurar ESLint + Prettier
5. Setup Git (si no existe)
6. Crear .gitignore

**Comando rápido:**
```bash
# Desde T:\Workspace\AiBot
npm init -y
npm install -D typescript @types/node
npx tsc --init
```

### Paso 2: Instalar Dependencias Core

**Dependencias requeridas:**
```bash
# Twitch integration
npm install @twurple/api @twurple/auth tmi.js

# Utilities
npm install dotenv js-yaml

# Logging
npm install pino pino-pretty

# Types
npm install -D @types/tmi.js @types/js-yaml
```

### Paso 3: Verificar FFmpeg

**Verificar instalación:**
```bash
ffmpeg -version
```

**Si no está instalado:**
- Windows: Descargar desde https://ffmpeg.org/download.html
- Añadir a PATH

### Paso 4: Crear Estructura de Carpetas

```
AiBot/
├── docs/                    # ✅ Ya creado
├── src/
│   ├── core/
│   │   ├── orchestrator.ts
│   │   ├── config.ts
│   │   └── logger.ts
│   ├── detection/
│   │   ├── stream-detector.ts
│   │   ├── audio-analyzer.ts
│   │   └── chat-analyzer.ts
│   ├── capture/
│   │   ├── hls-fetcher.ts
│   │   └── buffer-manager.ts
│   ├── processing/
│   │   ├── event-correlator.ts
│   │   └── clip-generator.ts
│   └── index.ts
├── tests/
│   └── (tests unitarios)
├── data/
│   ├── buffers/
│   └── clips/
├── logs/
├── config/
│   ├── config.yml
│   └── .env
├── scripts/
│   ├── install.sh
│   └── healthcheck.sh
├── package.json
├── tsconfig.json
└── README.md
```

### Paso 5: Crear Archivos de Configuración

**tsconfig.json:**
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

**.env.example:**
```
TWITCH_CLIENT_ID=your_client_id_here
TWITCH_CLIENT_SECRET=your_secret_here
TWITCH_CHANNEL_ID=12345678
TWITCH_CHANNEL_NAME=example_streamer
```

**config/config.yml:**
Ver ejemplo completo en `06-MVP-SCOPE.md`

---

## Semana 1: Stream Detection + HLS Capture

### Objetivo de la Semana
Capturar 30 minutos de un stream de Twitch en archivos .ts

### Tasks Específicos

#### Día 1-2: Stream Detector
**Archivo:** `src/detection/stream-detector.ts`

**Features:**
- [ ] Conectar a Twitch API con @twurple
- [ ] Poll cada 60s para verificar si canal está online
- [ ] Emitir eventos: `STREAM_ONLINE`, `STREAM_OFFLINE`
- [ ] Manejar rate limits de API
- [ ] Logs de cambios de estado

**Test:**
```bash
npm run dev
# Debería detectar cuando tu canal de prueba va online
```

#### Día 3-4: HLS Fetcher
**Archivo:** `src/capture/hls-fetcher.ts`

**Features:**
- [ ] Obtener .m3u8 playlist de stream
- [ ] Parsear playlist y detectar nuevos segmentos .ts
- [ ] Descargar segmentos con FFmpeg
- [ ] Guardar en `data/buffers/[stream_id]/segments/`
- [ ] Validar integridad de archivos

**Comando FFmpeg:**
```bash
ffmpeg -i "https://playlist.m3u8" -c copy -f segment -segment_time 2 segment_%03d.ts
```

#### Día 5: Buffer Manager
**Archivo:** `src/capture/buffer-manager.ts`

**Features:**
- [ ] Mantener lista de segmentos en memoria
- [ ] Eliminar segmentos > 10 min
- [ ] Tracking de uso de disco
- [ ] Método para obtener rango de segmentos

#### Día 6-7: Integration
**Archivo:** `src/core/orchestrator.ts`

**Features:**
- [ ] Inicializar StreamDetector
- [ ] Cuando stream online → iniciar HLSFetcher
- [ ] Pasar segmentos a BufferManager
- [ ] Cuando stream offline → limpiar buffers
- [ ] Logs de todo el flujo

**Criterio de éxito:**
```bash
# Ejecutar sistema
npm run start

# Resultado esperado:
# - Detecta stream online
# - Descarga segmentos continuamente
# - Buffer mantiene últimos 10 min
# - Al finalizar stream, limpia archivos
```

---

## Validación Semanal

### Checklist Semana 1
- [ ] Sistema detecta stream < 2 min de ir online
- [ ] Captura 30 min de stream sin errores
- [ ] Buffer mantiene segmentos correctamente
- [ ] Limpieza automática funciona
- [ ] Logs son claros y útiles
- [ ] Código está en Git con commits descriptivos

**Si NO cumple:** Debugging y refactoring. Extender 2-3 días.

**Si SÍ cumple:** Proceder a Semana 2 (Audio + Chat Analysis)

---

## Herramientas de Desarrollo Recomendadas

### IDE
- **VS Code** con extensiones:
  - ESLint
  - Prettier
  - TypeScript
  - GitLens

### Process Manager
- **PM2:** Para correr sistema 24/7
  ```bash
  npm install -g pm2
  pm2 start dist/index.js --name aibot
  pm2 logs aibot
  ```

### Debugging
- **Node.js Inspector:**
  ```bash
  node --inspect dist/index.js
  # Chrome DevTools: chrome://inspect
  ```

### Monitoring
- **htop:** Uso de CPU/RAM
- **ncdu:** Uso de disco
- **tail -f logs/app.log:** Ver logs en tiempo real

---

## Recursos Útiles

### Documentación Oficial
- Twitch API: https://dev.twitch.tv/docs/api
- @twurple docs: https://twurple.js.org
- FFmpeg docs: https://ffmpeg.org/documentation.html
- tmi.js docs: https://tmijs.com/

### Ejemplos de Código
- HLS download con FFmpeg: https://stackoverflow.com/questions/tagged/ffmpeg+hls
- Twitch API ejemplos: https://github.com/twurple/twurple/tree/main/examples

### Comunidad
- r/Twitch
- r/node
- Discord de desarrolladores Twitch

---

## Criterios para Pedir Ayuda

### Cuándo pedir ayuda a IA/humanos:
- Stuck > 2 horas en el mismo problema
- Error que no entiendes después de googlear
- Decisión arquitectónica (¿usar X o Y?)
- Code review (antes de commits grandes)

### Qué NO preguntar todavía:
- Features fuera de MVP scope
- Optimizaciones prematuras
- "¿Cómo hacer esto perfecto?"

**Enfoque:** Hacer que funcione primero, optimizar después.

---

## Métricas de Progreso

### Trackear Semanalmente
- [ ] Horas invertidas
- [ ] Features completados vs planeados
- [ ] Bugs encontrados y resueltos
- [ ] Commits hechos
- [ ] Tests pasados

### Red Flags (Señales de Alerta)
- No hay commits en 3+ días
- Stuck en mismo problema > 1 semana
- Scope creep (añadiendo features no planeados)
- No hay validación manual de features

---

## Plan de Comunicación

### Check-ins Recomendados
- **Diario:** 5 min review (¿qué hice? ¿qué haré? ¿blockers?)
- **Semanal:** Validación de criterios de éxito
- **Bi-semanal:** Review de roadmap (¿vamos bien?)

### Pedir Feedback
- Después de cada feature mayor
- Antes de proceder a siguiente fase
- Cuando hay decisiones arquitectónicas

---

## Expectativas Realistas

### Lo que VA a pasar:
- Bugs inesperados (especialmente con FFmpeg)
- Features tardan más de lo estimado (1.5-2x)
- Necesidad de refactoring
- Aprendizaje sobre la marcha

### Lo que NO debe pasar:
- Cambiar scope del MVP
- Añadir features "nice to have"
- Perfeccionismo paralizante
- Trabajar sin validar (code→code→code sin testing)

---

## Decisión: Comenzar Desarrollo

**Acción inmediata:** Inicializar proyecto (Paso 1-4)

**Objetivo esta semana:** Stream Detection + HLS Capture funcionando

**Deadline Semana 1:** 7 días desde hoy (2026-01-10)

---

## Comando para Empezar AHORA

```bash
# 1. Crear carpetas
mkdir -p src/core src/detection src/capture src/processing tests config data/buffers data/clips logs scripts

# 2. Inicializar npm
npm init -y

# 3. Instalar dependencias
npm install @twurple/api @twurple/auth tmi.js dotenv js-yaml pino pino-pretty
npm install -D typescript @types/node @types/tmi.js @types/js-yaml eslint prettier

# 4. Inicializar TypeScript
npx tsc --init

# 5. Crear .env
touch .env
echo "TWITCH_CLIENT_ID=\nTWITCH_CLIENT_SECRET=\nTWITCH_CHANNEL_ID=\nTWITCH_CHANNEL_NAME=" > .env

# 6. Inicializar Git (si no existe)
git init
touch .gitignore

# 7. Crear README básico
echo "# AiBot - Automated Stream Clipping System\n\nMVP in progress..." > README.md
```

---

**Estás listo. Es hora de escribir código.**

¿Comenzamos con el StreamDetector ahora mismo? 🚀
