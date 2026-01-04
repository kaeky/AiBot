# Roadmap de Desarrollo - Sistema de Clipping Automatizado

## Visión General

**Objetivo:** Construir un sistema end-to-end de detección, clipping, edición y publicación automatizada de streams.

**Estrategia:** Desarrollo iterativo por fases con validación obligatoria entre cada fase.

**Timeline total:** 22-30 semanas (5-7 meses)

---

## Fases del Proyecto

```
FASE 1: MVP Core (Detección + Clips)        [8-10 semanas]
   ↓ VALIDAR
FASE 2: Edición Automática                  [4-6 semanas]
   ↓ VALIDAR
FASE 3: Multi-Plataforma                    [4-6 semanas]
   ↓ VALIDAR
FASE 4: SaaS Features                       [6-8 semanas]
   ↓ LAUNCH
```

---

## FASE 1: MVP Core (8-10 semanas)

**Objetivo:** Sistema que detecta momentos en vivo y genera clips crudos automáticamente.

### Semana 1-2: Stream Detection + HLS Capture

**Deliverables:**
- [ ] Detector de streams online/offline para Twitch
- [ ] Captura de playlists HLS (.m3u8)
- [ ] Descarga de segmentos .ts en tiempo real
- [ ] Buffer circular de segmentos (10 min)

**Componentes:**
- `StreamDetector` (polling API Twitch)
- `HLSFetcher` (FFmpeg wrapper)
- `BufferManager` (gestión de archivos .ts)

**Tecnologías:**
- Node.js + TypeScript
- `@twurple/api` para Twitch
- FFmpeg para HLS
- File system para buffer

**Criterios de éxito:**
- ✅ Detecta stream online en < 30 segundos
- ✅ Captura segmentos sin pérdida
- ✅ Buffer mantiene últimos 10 min
- ✅ Limpieza automática de archivos viejos

---

### Semana 3-4: Análisis de Audio y Chat

**Deliverables:**
- [ ] Analizador de audio (RMS, picos)
- [ ] Analizador de chat (mensajes/seg, emojis, caps)
- [ ] Pipeline de análisis en tiempo real
- [ ] Logs de eventos detectados

**Componentes:**
- `AudioAnalyzer` (FFmpeg + análisis de volumen)
- `ChatAnalyzer` (Twitch IRC)
- `EventLogger` (timestamp + métricas)

**Tecnologías:**
- FFmpeg para análisis de audio
- `tmi.js` para chat de Twitch
- Algoritmos de detección de picos (RMS threshold)

**Criterios de éxito:**
- ✅ Detecta picos de audio > X dB
- ✅ Conecta a chat y procesa mensajes
- ✅ Calcula métricas en tiempo real
- ✅ Latencia < 5 segundos

---

### Semana 5-6: Event Correlator + Clip Generation

**Deliverables:**
- [ ] Correlador de eventos (audio + chat)
- [ ] Generador de clips (extrae segmentos del buffer)
- [ ] Sistema de post-roll (espera 10-15s después del evento)
- [ ] Concatenación de segmentos .ts

**Componentes:**
- `EventCorrelator` (reglas de correlación)
- `ClipGenerator` (FFmpeg concat)
- `ClipMetadata` (timestamp, duración, score)

**Algoritmo base:**
```typescript
if (audioPeak > threshold && chatSpike > threshold) {
  // Esperar post-roll
  await delay(15000);
  // Extraer clip: [evento - 10s, evento + 20s]
  generateClip(timestamp - 10, timestamp + 20);
}
```

**Criterios de éxito:**
- ✅ Detecta al menos 5 eventos por stream de 3 horas
- ✅ Clips tienen duración 20-40s
- ✅ Post-roll funciona correctamente
- ✅ Concatenación sin glitches

---

### Semana 7-8: Integration + Testing

**Deliverables:**
- [ ] Orchestrator principal (maneja todo el pipeline)
- [ ] Sistema de logs estructurado
- [ ] Manejo de errores y recovery
- [ ] Testing con streams reales (3+ horas)

**Componentes:**
- `StreamOrchestrator` (coordina todos los módulos)
- `ErrorHandler` (retry logic, graceful shutdown)
- `Logger` (Winston o Pino)

**Tests:**
- Captura de stream completo sin crashes
- Generación de múltiples clips
- Recovery después de errores
- Limpieza de recursos

**Criterios de éxito (VALIDACIÓN FASE 1):**
- ✅ Sistema corre 3+ horas sin intervención
- ✅ Genera 5+ clips por stream
- ✅ Precisión > 60% (manual review de relevancia)
- ✅ Sin fugas de memoria o disco

---

### Semana 9-10: Buffer y Refinamiento

**Actividades:**
- Optimización de detección (ajuste de thresholds)
- Reducción de falsos positivos
- Mejora de performance
- Documentación del código

**Si validación falla:** Extender 1-2 semanas adicionales

---

## FASE 2: Edición Automática (4-6 semanas)

**Objetivo:** Clips crudos → Clips editados con crop vertical, subtítulos y normalización de audio.

### Semana 11-12: Crop Vertical + Zoom Dinámico

**Deliverables:**
- [ ] Crop de 16:9 a 9:16 (vertical)
- [ ] Detección de región de interés (centro, cara, acción)
- [ ] Zoom inteligente (opcional)
- [ ] Normalización de resolución (1080x1920)

**Componentes:**
- `VideoEditor` (FFmpeg filters)
- `CropDetector` (análisis de frame o reglas fijas)

**FFmpeg filters:**
```bash
# Crop vertical centrado
ffmpeg -i input.mp4 -vf "crop=ih*9/16:ih" output.mp4

# Con reescalado
ffmpeg -i input.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920" output.mp4
```

**Criterios de éxito:**
- ✅ 100% de clips croppeados correctamente
- ✅ Sin distorsión o pixelado
- ✅ Tiempo procesamiento < 2x duración clip
- ✅ GPU acceleration funciona (NVENC)

---

### Semana 13-14: Subtítulos Automáticos

**Deliverables:**
- [ ] Transcripción de audio con Whisper AI
- [ ] Generación de archivo .srt
- [ ] Quemado de subtítulos en video (burn-in)
- [ ] Formato y estilo de subtítulos

**Componentes:**
- `Transcriber` (Whisper API o local)
- `SubtitleGenerator` (formatea .srt)
- `SubtitleBurner` (FFmpeg overlay)

**Tecnologías:**
- OpenAI Whisper (local con `whisper.cpp` o API)
- FFmpeg para burn-in de subtítulos

**Ejemplo:**
```bash
# Transcribir
whisper audio.mp3 --model medium --language es

# Quemar subtítulos
ffmpeg -i video.mp4 -vf "subtitles=subs.srt:force_style='FontSize=24'" output.mp4
```

**Criterios de éxito:**
- ✅ Transcripción con < 10% error rate (manual review)
- ✅ Subtítulos sincronizados correctamente
- ✅ Formato legible en móvil
- ✅ Procesamiento < 3x duración clip

---

### Semana 15-16: Audio Normalization + Testing

**Deliverables:**
- [ ] Normalización de volumen (loudness)
- [ ] Eliminación de silencios
- [ ] Fade in/out
- [ ] Testing completo del pipeline de edición

**FFmpeg:**
```bash
# Normalización
ffmpeg -i input.mp4 -af "loudnorm=I=-16:TP=-1.5:LRA=11" output.mp4
```

**Criterios de éxito (VALIDACIÓN FASE 2):**
- ✅ Clips editados tienen calidad profesional (subjective)
- ✅ Subtítulos en 100% de clips
- ✅ Audio consistente entre clips
- ✅ Tiempo total < 5 min por clip

**Si validación falla:** Revisar configuración FFmpeg, considerar servicios cloud para transcripción

---

## FASE 3: Multi-Plataforma (4-6 semanas)

**Objetivo:** Publicar clips automáticamente a YouTube Shorts, TikTok, Instagram Reels, Facebook Reels.

### Semana 17-18: YouTube Shorts + TikTok

**Deliverables:**
- [ ] Integración YouTube Data API v3
- [ ] Upload automático a YouTube Shorts
- [ ] Integración TikTok API
- [ ] Upload automático a TikTok
- [ ] Manejo de metadata (título, descripción, hashtags)

**APIs:**
- YouTube: `googleapis` npm package
- TikTok: TikTok for Developers API

**Componentes:**
- `YouTubePublisher`
- `TikTokPublisher`
- `MetadataGenerator` (títulos, hashtags)

**Ejemplo YouTube:**
```typescript
const youtube = google.youtube('v3');
await youtube.videos.insert({
  part: 'snippet,status',
  requestBody: {
    snippet: {
      title: 'Amazing moment!',
      description: 'Auto-generated clip',
      tags: ['gaming', 'highlight'],
    },
    status: { privacyStatus: 'public' },
  },
  media: { body: fs.createReadStream('clip.mp4') },
});
```

**Criterios de éxito:**
- ✅ Upload exitoso a YouTube Shorts (100%)
- ✅ Upload exitoso a TikTok (>90%)
- ✅ Metadata correcto
- ✅ No ToS violations

---

### Semana 19-20: Instagram + Facebook Reels

**Deliverables:**
- [ ] Integración Instagram Graph API
- [ ] Upload a Instagram Reels
- [ ] Integración Facebook Graph API
- [ ] Upload a Facebook Reels
- [ ] Retry logic y error handling

**APIs:**
- Meta Graph API para ambas plataformas

**Componentes:**
- `InstagramPublisher`
- `FacebookPublisher`
- `PublishQueue` (cola de publicación con retries)

**Criterios de éxito (VALIDACIÓN FASE 3):**
- ✅ 4/5 plataformas funcionando (90% success rate)
- ✅ Clips publicados en < 10 min desde generación
- ✅ Error handling robusto
- ✅ Logs de todas las publicaciones
- ✅ Promedio > 500 views por clip (después de 48h)

**Si validación falla:** Enfocarse en 2 plataformas principales (YouTube + TikTok)

---

## FASE 4: SaaS Features (6-8 semanas)

**Objetivo:** Convertir herramienta local en plataforma multi-tenant SaaS.

### Semana 21-22: Multi-Tenant Architecture

**Deliverables:**
- [ ] Database schema (users, streams, clips, settings)
- [ ] Multi-tenant orchestration (múltiples streams simultáneos)
- [ ] Resource isolation (CPU, memoria, disco por usuario)
- [ ] Job queue system (Bull, BeeQueue)

**Base de datos:**
- PostgreSQL para metadata
- Redis para colas y cache

**Schema:**
```sql
users (id, email, plan, credits)
streams (id, user_id, platform, channel_id, status)
clips (id, stream_id, timestamp, status, metadata)
publications (id, clip_id, platform, url, views)
```

**Componentes:**
- `UserService`
- `StreamService`
- `MultiStreamOrchestrator`
- `ResourceManager`

---

### Semana 23-24: Authentication + Billing

**Deliverables:**
- [ ] User authentication (JWT)
- [ ] OAuth para Twitch, YouTube, TikTok, etc.
- [ ] Subscription management (Stripe)
- [ ] Usage tracking y credits

**Tecnologías:**
- Auth: Passport.js o NextAuth
- Billing: Stripe
- OAuth: plataformas respectivas

**Componentes:**
- `AuthService`
- `BillingService`
- `UsageTracker`

---

### Semana 25-26: Dashboard Web

**Deliverables:**
- [ ] Frontend (Next.js o React)
- [ ] Dashboard de streams activos
- [ ] Biblioteca de clips generados
- [ ] Configuración de detección (thresholds)
- [ ] Estadísticas y analytics

**Features:**
- Ver streams en vivo monitoreados
- Revisar clips antes de publicar (modo manual)
- Configurar canales y plataformas de publicación
- Ver métricas (views, engagement)

**Stack:**
- Next.js + TypeScript
- TailwindCSS
- React Query
- Chart.js para gráficas

---

### Semana 27-28: DevOps + Deployment

**Deliverables:**
- [ ] Dockerización de todos los servicios
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Deployment a cloud (AWS/GCP/Hetzner)
- [ ] Monitoring y alertas (Sentry, Datadog)
- [ ] Backup automático

**Infraestructura cloud:**
- Compute: VPS con GPU (Vast.ai, RunPod) o AWS EC2 g4dn
- Storage: S3 compatible
- Database: Managed PostgreSQL
- Queue: Managed Redis

**Criterios de éxito (VALIDACIÓN FASE 4):**
- ✅ 3 usuarios beta usando el sistema
- ✅ Uptime > 95%
- ✅ 1 usuario convierte a pago
- ✅ Costos operativos < 50% ingresos

---

## FASE 5: Optimización y Crecimiento (Continuo)

**Actividades post-launch:**
- Machine Learning para detección (reemplazar reglas)
- Optimización de costos (encoding, storage)
- Features avanzadas (A/B testing de thumbnails, analytics predictivo)
- Integración con más plataformas
- Programa de afiliados

---

## Hitos Clave

| Fecha | Hito | Validación |
|-------|------|------------|
| Semana 2 | PoC de captura HLS | Stream capturado completo |
| Semana 8 | MVP Core funcional | 5+ clips generados automáticamente |
| Semana 16 | Edición automática | Clips con subtítulos y crop |
| Semana 20 | Multi-plataforma | Publicado en 4+ plataformas |
| Semana 28 | SaaS Beta | 3 usuarios beta activos |
| Semana 32+ | Launch público | 10+ clientes pagando |

---

## Dependencias Críticas

### Técnicas
- FFmpeg disponible y funcional
- APIs de plataformas activas y sin cambios
- GPU para encoding (NVENC)
- Ancho de banda suficiente

### Negocio
- Acceso a streamers para testing
- Presupuesto para APIs de pago (Whisper, cloud)
- Legal review de ToS completado

---

## Riesgos por Fase

### Fase 1
- **Riesgo:** Detección de momentos muy imprecisa
- **Mitigación:** Empezar con reglas conservadoras, ajustar con feedback

### Fase 2
- **Riesgo:** Subtítulos de baja calidad
- **Mitigación:** Usar Whisper medium/large, considerar revisión humana

### Fase 3
- **Riesgo:** APIs deprecadas o ToS violations
- **Mitigación:** Usar SDKs oficiales, monitoring de cambios

### Fase 4
- **Riesgo:** Costos de cloud excesivos
- **Mitigación:** Pricing basado en costos reales, empezar con pocos usuarios

---

## Métricas de Tracking

### Desarrollo
- Velocity (story points/semana)
- Bugs críticos abiertos
- Code coverage
- Build time

### Producto
- Uptime del sistema
- Clips generados/día
- Precisión de detección (manual review)
- Tiempo promedio de procesamiento

### Negocio
- Usuarios activos
- Retention rate
- MRR (Monthly Recurring Revenue)
- CAC (Customer Acquisition Cost)
- Churn rate

---

## Plan de Contingencia

### Si Fase 1 falla (semana 10)
- **Opción A:** Simplificar detección (solo audio O solo chat)
- **Opción B:** Pivotear a semi-automatizado (humano aprueba momentos)
- **Opción C:** Usar API de clips existente de Twitch

### Si monetización no valida (semana 30)
- **Opción A:** Pivotar a agencia (tú gestionas canales de clientes)
- **Opción B:** Freemium con features premium
- **Opción C:** Vender como white-label a plataformas

---

## Recursos Necesarios

### Desarrollo (Fases 1-3)
- Tiempo: Full-time (24/7 disponible)
- Costo: $0 (local, software libre)

### SaaS (Fase 4)
- Cloud compute: $200-500/mes (primeros 10 usuarios)
- APIs de pago: $50-100/mes (Whisper, etc.)
- Domain + hosting: $20/mes
- **Total:** $270-620/mes

### Marketing (Post-launch)
- Ads: $500-1000/mes
- Content creation: Tiempo
- Community management: Tiempo

---

## Conclusión

**Roadmap realista de 5-7 meses con validación en cada fase.**

Próximo paso: Comenzar Fase 1, Semana 1 - Stream Detection + HLS Capture.

**¿Aprobado para comenzar desarrollo?** ✅
