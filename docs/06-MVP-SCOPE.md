# MVP Scope - Definición Exacta

## Objetivo del MVP

**Construir el sistema mínimo viable que demuestre el valor core del producto:**

"Sistema que detecta momentos relevantes en un stream en vivo y genera clips automáticamente sin intervención humana."

**NO incluir:** Edición avanzada, multi-plataforma, SaaS features.

**Timeline:** 8 semanas

---

## Criterios de Éxito del MVP

### Criterios Técnicos
1. ✅ Sistema captura 1 stream de Twitch completo (3+ horas) sin crashes
2. ✅ Genera 5-10 clips por stream de 3 horas
3. ✅ Precisión de detección > 60% (revisión manual de relevancia)
4. ✅ Clips tienen duración 20-40 segundos
5. ✅ Latencia: clip generado < 2 min después del evento
6. ✅ Sin fugas de memoria o disco
7. ✅ Sistema corre 24/7 con watchdog automático

### Criterios de Producto
1. ✅ 1 streamer real usa el sistema durante 1 semana completa
2. ✅ Al menos 30% de clips generados son "publicables" (manual review)
3. ✅ Sistema requiere < 10 min/día de mantenimiento
4. ✅ Feedback positivo del usuario beta (NPS > 6)

---

## Features IN SCOPE

### 1. Stream Detection
- [x] Polling de Twitch API cada 60s
- [x] Detectar cuando canal va online/offline
- [x] Iniciar/detener captura automáticamente
- [x] Guardar metadata del stream (título, juego, fecha)

### 2. HLS Capture
- [x] Obtener playlist .m3u8 del stream
- [x] Descargar segmentos .ts en tiempo real
- [x] Validar integridad de segmentos
- [x] Reintento automático en caso de fallo

### 3. Buffer Management
- [x] Mantener buffer circular de 10 minutos
- [x] Almacenar en disco (NVMe para velocidad)
- [x] Limpiar segmentos > 10 min automáticamente
- [x] Tracking de uso de disco

### 4. Audio Analysis
- [x] Extraer audio de segmentos .ts
- [x] Calcular RMS (volumen) por segundo
- [x] Detectar picos > threshold configurable
- [x] Calcular variación de RMS (delta)
- [x] Loggear eventos de audio

### 5. Chat Analysis
- [x] Conectar a chat de Twitch (IRC)
- [x] Contar mensajes por segundo (ventana de 10s)
- [x] Detectar picos de actividad (> 2x baseline)
- [x] Detectar emojis y caps (indicadores de hype)
- [x] Loggear eventos de chat

### 6. Event Correlation
- [x] Combinar señales de audio + chat
- [x] Regla base: `audioPeak && chatSpike` dentro de ventana de ±5s
- [x] Scoring de eventos (audio weight + chat weight)
- [x] Filtrar eventos duplicados (< 30s entre eventos)
- [x] Configuración de thresholds vía archivo config

### 7. Clip Generation
- [x] Esperar post-roll (15s después del evento)
- [x] Extraer segmentos del buffer: `[evento - 10s, evento + 20s]`
- [x] Concatenar segmentos .ts con FFmpeg
- [x] Generar archivo .mp4 final
- [x] Guardar metadata del clip (timestamp, score, duración)

### 8. Storage
- [x] Estructura de carpetas organizada:
  ```
  /data
    /buffers
      /[stream_id]
        /segments
    /clips
      /[stream_id]
        /[date]
          clip_[timestamp].mp4
          clip_[timestamp].json
  ```
- [x] Limpieza automática de buffers viejos
- [x] Retención de clips: 7 días

### 9. Orchestration
- [x] Proceso principal que coordina todos los módulos
- [x] State machine del stream (offline → online → capturing → offline)
- [x] Error handling y recovery
- [x] Graceful shutdown (finalizar clips en progreso)

### 10. Logging & Monitoring
- [x] Logs estructurados (JSON)
- [x] Niveles: debug, info, warn, error
- [x] Rotación de logs diaria
- [x] Metrics básicos: clips generados, eventos detectados, uptime

### 11. Configuration
- [x] Archivo de configuración (YAML o JSON)
- [x] Variables configurables:
  - Twitch channel ID
  - Audio threshold
  - Chat threshold
  - Buffer size (minutos)
  - Clip pre-roll / post-roll
- [x] Hot-reload de configuración (sin reiniciar sistema)

---

## Features OUT OF SCOPE (Post-MVP)

### Edición Automática
- ❌ Crop vertical (9:16)
- ❌ Zoom dinámico
- ❌ Subtítulos
- ❌ Normalización de audio
- ❌ Efectos visuales

**Razón:** MVP valida DETECCIÓN, no edición. Clips crudos son suficientes.

### Publicación Automática
- ❌ Upload a YouTube
- ❌ Upload a TikTok
- ❌ Upload a Instagram/Facebook
- ❌ Generación de títulos/hashtags

**Razón:** Publicación manual en MVP. Validar primero que clips sean buenos.

### Multi-Stream
- ❌ Captura de múltiples streams simultáneos
- ❌ Kick support
- ❌ YouTube Live support

**Razón:** 1 stream es suficiente para validar. Complejidad operativa muy alta.

### SaaS Features
- ❌ User authentication
- ❌ Web dashboard
- ❌ API REST
- ❌ Multi-tenancy
- ❌ Billing

**Razón:** MVP es local, single-user. SaaS es Fase 4.

### Machine Learning
- ❌ Detección con ML/IA
- ❌ Clasificación de momentos
- ❌ Predicción de viralidad

**Razón:** Reglas simples primero. ML si es necesario después.

### Analytics
- ❌ Dashboard de métricas
- ❌ Reportes
- ❌ Integración con analytics de plataformas

**Razón:** No crítico para validación técnica.

---

## Stack Tecnológico del MVP

### Backend
- **Runtime:** Node.js 18+ (TypeScript)
- **Framework:** Ninguno (vanilla Node para control total)
- **Process management:** PM2 o node script directo

### External Tools
- **FFmpeg:** Para captura HLS, procesamiento video/audio
- **Twitch API:** `@twurple/api` para detección de streams
- **Twitch Chat:** `tmi.js` para IRC

### Storage
- **File system:** Local (NVMe + SSD)
- **No database:** Metadata en archivos JSON

### Configuration
- **Format:** JSON o YAML
- **Library:** `dotenv` para secrets, `js-yaml` para config

### Logging
- **Library:** `pino` (fast, structured logging)
- **Transport:** File + Console

### Monitoring
- **Healthcheck:** HTTP endpoint simple (Express)
- **Watchdog:** PM2 auto-restart o custom script

---

## Arquitectura del MVP

```
┌─────────────────────────────────────────────────┐
│                  Orchestrator                    │
│  (Coordina todo, state machine)                 │
└───────────┬─────────────────────────────────────┘
            │
            ├──► StreamDetector (Twitch API poll)
            │
            ├──► HLSFetcher (FFmpeg)
            │         │
            │         ▼
            │    BufferManager
            │         │
            │         ├──► AudioAnalyzer (FFmpeg)
            │         │         │
            │         │         ▼
            │         │    [Audio Events]
            │         │
            │         └──► ChatAnalyzer (tmi.js)
            │                   │
            │                   ▼
            │              [Chat Events]
            │
            ├──► EventCorrelator
            │         │
            │         ▼
            │    [Correlated Events]
            │
            └──► ClipGenerator (FFmpeg concat)
                      │
                      ▼
                 [Clips guardados]
```

**Comunicación:** Event Emitter (Node.js built-in)

---

## Configuración del Sistema

### config.yml (ejemplo)

```yaml
twitch:
  channel_id: "12345678"
  channel_name: "example_streamer"
  client_id: "your_client_id"
  client_secret: "your_secret"
  poll_interval: 60 # segundos

capture:
  buffer_duration: 600 # 10 minutos en segundos
  segment_duration: 2 # duración de segmentos .ts
  quality: "best" # o 720p, 480p, etc.

detection:
  audio:
    enabled: true
    threshold_db: -20 # pico de audio > -20dB
    window_size: 10 # segundos

  chat:
    enabled: true
    threshold_multiplier: 2.0 # 2x baseline
    window_size: 10 # segundos

  correlation:
    time_window: 5 # ± segundos para correlacionar
    min_score: 0.6 # 0-1, mínimo para generar clip

clip:
  pre_roll: 10 # segundos antes del evento
  post_roll: 20 # segundos después del evento
  min_duration: 20 # duración mínima
  max_duration: 45 # duración máxima
  cooldown: 30 # mínimo entre clips

storage:
  base_path: "./data"
  retention_days: 7
  max_disk_usage_gb: 100

logging:
  level: "info" # debug | info | warn | error
  file: "./logs/app.log"
  rotation: "daily"

monitoring:
  healthcheck_port: 3000
  metrics_interval: 60 # segundos
```

---

## User Flow del MVP

### Setup (Una vez)
1. Instalar Node.js + FFmpeg
2. Clonar repo
3. `npm install`
4. Configurar `config.yml` (channel ID, API keys)
5. `npm run start`

### Operación Diaria
1. Sistema detecta stream automáticamente
2. Captura inicia
3. Clips se generan en `/data/clips/[stream_id]/[date]/`
4. Usuario revisa clips manualmente
5. Usuario sube clips relevantes a plataformas (manual)

### Mantenimiento
- Revisar logs si hay problemas
- Ajustar thresholds en config.yml si detección es mala
- Limpiar disco si es necesario (automático, pero verificar)

---

## Deliverables del MVP

### Código
- [ ] `src/orchestrator.ts` - Proceso principal
- [ ] `src/stream-detector.ts` - Detección de streams
- [ ] `src/hls-fetcher.ts` - Captura HLS
- [ ] `src/buffer-manager.ts` - Gestión de buffer
- [ ] `src/audio-analyzer.ts` - Análisis de audio
- [ ] `src/chat-analyzer.ts` - Análisis de chat
- [ ] `src/event-correlator.ts` - Correlación de eventos
- [ ] `src/clip-generator.ts` - Generación de clips
- [ ] `src/config.ts` - Manejo de configuración
- [ ] `src/logger.ts` - Sistema de logs
- [ ] `tests/` - Tests unitarios básicos

### Documentación
- [ ] README.md - Setup y uso
- [ ] ARCHITECTURE.md - Explicación técnica
- [ ] CONFIG.md - Todas las variables configurables
- [ ] TROUBLESHOOTING.md - Problemas comunes

### Scripts
- [ ] `package.json` con scripts (start, dev, test)
- [ ] `install.sh` - Script de instalación automática
- [ ] `healthcheck.sh` - Verificar que sistema está corriendo

---

## Testing del MVP

### Tests Manuales
1. **Smoke test:** Sistema inicia sin errores
2. **Stream detection:** Detecta stream en < 2 min de ir online
3. **Capture:** Captura 30 min de stream sin problemas
4. **Clip generation:** Genera al menos 1 clip en stream de 1 hora
5. **Recovery:** Sistema se recupera si FFmpeg crashea
6. **Shutdown:** Graceful shutdown sin corrupción de archivos

### Tests con Usuario Beta
1. Configurar sistema para canal del usuario
2. Dejar correr 1 semana completa (7 streams)
3. Recolectar feedback:
   - ¿Cuántos clips se generaron?
   - ¿Cuántos eran relevantes?
   - ¿Cuántos falsos positivos?
   - ¿Cuántos momentos se perdieron?
   - ¿Estabilidad del sistema?

---

## Métricas de Éxito Cuantificadas

| Métrica | Objetivo | Método de medición |
|---------|----------|-------------------|
| Uptime | > 95% | Logs de crashes vs tiempo total |
| Clips generados | 5-10 por stream 3h | Contar archivos .mp4 |
| Precisión | > 60% relevantes | Manual review de clips |
| Falsos negativos | < 20% momentos perdidos | Usuario reporta momentos perdidos |
| Latencia | < 2 min evento→clip | Timestamp del evento vs archivo creado |
| Uso de disco | < 50 GB | `df -h` |
| Uso de CPU | < 70% promedio | `top` o `htop` |
| Uso de RAM | < 16 GB | `free -h` |

---

## Riesgos del MVP

| Riesgo | Probabilidad | Mitigación |
|--------|--------------|------------|
| Detección muy imprecisa (< 30%) | ALTA | Iteración rápida de thresholds, considerar señales adicionales |
| FFmpeg crashes frecuentes | MEDIA | Watchdog, limits de memoria, segmentos más cortos |
| Twitch cambia formato HLS | BAJA | Monitoring, fallback a calidades alternativas |
| Usuario beta no encuentra valor | MEDIA | Expectativas claras, ajustar detección a su contenido |
| Complejidad subestimada | ALTA | Time-boxes estrictos, cortar features si es necesario |

---

## Timeline Semanal del MVP

### Semana 1-2: Foundation
- Setup de proyecto
- StreamDetector + HLSFetcher
- BufferManager básico
- **Milestone:** Captura 30 min de stream

### Semana 3-4: Analysis
- AudioAnalyzer
- ChatAnalyzer
- Logging y configuración
- **Milestone:** Detecta eventos en logs

### Semana 5-6: Clip Generation
- EventCorrelator
- ClipGenerator
- Integration completa
- **Milestone:** Genera primer clip end-to-end

### Semana 7: Testing & Refinement
- Tests manuales extensivos
- Bug fixing
- Optimización de thresholds
- **Milestone:** Sistema estable 3+ horas

### Semana 8: Beta Testing
- Deploy para usuario beta
- Monitoreo y ajustes
- Recolección de feedback
- **Milestone:** Usuario satisfecho, validación exitosa

---

## Decisión: Comenzar Desarrollo

**MVP aprobado para desarrollo:** ✅

**Scope definido y acotado:** ✅

**Recursos disponibles:** ✅

**Next step:** Inicializar proyecto y comenzar Semana 1

---

**¿Listo para crear el proyecto y comenzar a programar?**
