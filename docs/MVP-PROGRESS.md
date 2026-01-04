# Progreso del MVP - Sistema de Clipping Automatizado

**Última actualización:** 2026-01-04
**Estado:** 40% Completado

---

## Objetivo del MVP

**Sistema que detecta momentos relevantes en un stream en vivo y genera clips automáticamente.**

**Timeline:** 8 semanas
**Progreso actual:** Semana 1, Día 1 ✅

---

## Componentes del MVP

### ✅ COMPLETADO (40%)

#### 1. Stream Detection ✅
**Status:** Funcional y operativo

**Qué hace:**
- Detecta cuando stream va online/offline
- Obtiene metadata (título, viewers, HLS URL)
- Polling cada 90 segundos

**Archivos:**
- `src/detection/stream-detector.ts`

---

#### 2. HLS Capture ✅
**Status:** Funcional y operativo

**Qué hace:**
- Captura stream con FFmpeg
- Guarda segmentos de 2s en tiempo real
- Headers CORS configurados

**Archivos:**
- `src/capture/hls-fetcher.ts`

---

#### 3. Core Infrastructure ✅
**Status:** Completo

**Qué incluye:**
- Types system
- Logger (Pino)
- Configuration (YAML + .env)

**Archivos:**
- `src/core/types.ts`
- `src/core/logger.ts`
- `src/core/config.ts`

---

#### 4. BufferManager ✅
**Status:** COMPLETADO - Funcional y operativo

**Qué hace:**
- Mantiene buffer circular de 10 minutos (600s)
- Limpia segmentos viejos automáticamente cada 30s
- Provee API para extraer rangos de tiempo
- Gestiona uso de disco (100GB máx)
- Event emitter para segment:added, segment:removed, cleanup:completed

**Funcionalidad clave:**
```typescript
// Obtener segmentos de los últimos 30 segundos
const segments = bufferManager.getSegments({
  start: timestamp - 30000,
  end: timestamp + 10000
});

// Stats del buffer
const stats = bufferManager.getStats();
// { segmentCount, oldestTimestamp, newestTimestamp, bufferDurationSeconds }
```

**Archivos:**
- `src/capture/buffer-manager.ts`
- `src/test-buffer-manager.ts`

**Integración:**
- ✅ Conectado con HLSFetcher en `test-integrated.ts`
- ✅ Auto-start cuando stream online
- ✅ Auto-cleanup de segmentos > 10 minutos
- ✅ Logs de buffer stats cada 60s

---

## ⏳ FALTA PARA MVP (60%)

### 5. Audio Analyzer ⏳
**Status:** NO INICIADO
**Prioridad:** 🔴 ALTA
**Tiempo estimado:** 2-3 días

**Qué debe hacer:**
- Analizar audio de segmentos capturados
- Calcular RMS (volumen) por segundo
- Detectar picos de audio (gritos, explosiones, etc.)
- Emitir eventos cuando detecta pico

**Tecnología:**
- FFmpeg/FFprobe para extraer audio
- Cálculo de RMS
- Threshold configurable

**Ejemplo de detección:**
```typescript
// Detectar pico de audio
audioAnalyzer.on('peak', (timestamp, rms) => {
  // RMS > -20dB = momento intenso
  console.log(`Audio spike at ${timestamp}: ${rms}dB`);
});
```

**Por qué es importante:** Detecta momentos emocionantes (kills, victorias, sustos, etc.)

---

### 6. Chat Analyzer ⏳
**Status:** NO INICIADO
**Prioridad:** 🔴 ALTA
**Tiempo estimado:** 2-3 días

**Qué debe hacer:**
- Conectar al chat de Kick (WebSocket/Pusher)
- Contar mensajes por segundo
- Detectar emojis, caps, repeticiones
- Detectar picos de actividad

**Tecnología:**
- Pusher JS o WebSocket
- Análisis de texto
- Baseline + spike detection

**Ejemplo de detección:**
```typescript
// Detectar explosión de chat
chatAnalyzer.on('spike', (timestamp, messagesPerSecond) => {
  // Chat spike = algo interesante pasó
  console.log(`Chat spike at ${timestamp}: ${messagesPerSecond} msg/s`);
});
```

**Por qué es importante:** El chat reacciona a momentos épicos. Es señal confiable.

---

### 7. Event Correlator ⏳
**Status:** NO INICIADO
**Prioridad:** 🟡 MEDIA
**Tiempo estimado:** 2-3 días

**Qué debe hacer:**
- Combinar señales de audio + chat
- Aplicar reglas de correlación
- Generar "eventos" de momentos relevantes
- Scoring de eventos

**Lógica básica:**
```typescript
if (audioPeak && chatSpike && dentroDe5Segundos) {
  // MOMENTO RELEVANTE DETECTADO
  emitEvent({
    timestamp,
    score: calculateScore(audioLevel, chatActivity),
    type: 'highlight'
  });
}
```

**Por qué es importante:** Combinar múltiples señales reduce falsos positivos.

---

### 8. Clip Generator ⏳
**Status:** NO INICIADO
**Prioridad:** 🟡 MEDIA
**Tiempo estimado:** 2-3 días

**Qué debe hacer:**
- Recibir eventos del correlador
- Esperar post-roll (15s después del evento)
- Extraer segmentos del buffer
- Concatenar segmentos con FFmpeg
- Generar archivo MP4 final

**Flujo:**
```typescript
// Evento detectado a las 10:30:45
// Esperar post-roll (15s)
await delay(15000);

// Extraer: [10:30:35, 10:31:05] (30s total)
const segments = bufferManager.getSegments(
  timestamp - 10,
  timestamp + 20
);

// Concatenar con FFmpeg
const clipPath = await clipGenerator.generate(segments);
// Resultado: clip_20260104_103045.mp4
```

**Por qué es importante:** Convierte eventos en clips reales usables.

---

### 9. Orchestrator Final ⏳
**Status:** PARCIAL (solo detector + fetcher)
**Prioridad:** 🟡 MEDIA
**Tiempo estimado:** 2-3 días

**Qué debe hacer:**
- Coordinar todos los componentes
- State machine completo
- Manejo de errores global
- Cleanup y recovery
- Métricas y estadísticas

**Por qué es importante:** Une todo el sistema en un flujo coherente.

---

## Resumen Visual

```
✅ StreamDetector       [████████████████████] 100%
✅ HLSFetcher          [████████████████████] 100%
✅ Core Infrastructure [████████████████████] 100%
✅ BufferManager       [████████████████████] 100%
⏳ AudioAnalyzer       [░░░░░░░░░░░░░░░░░░░░]   0%
⏳ ChatAnalyzer        [░░░░░░░░░░░░░░░░░░░░]   0%
⏳ EventCorrelator     [░░░░░░░░░░░░░░░░░░░░]   0%
⏳ ClipGenerator       [░░░░░░░░░░░░░░░░░░░░]   0%
⏳ Orchestrator        [████████░░░░░░░░░░░░]  40%

TOTAL: ████████░░░░░░░░░░░░░░░░░░░░░░░░░░ 40%
```

---

## Timeline Realista

### Semana 1 (Actual)
- [x] Día 1: StreamDetector + HLSFetcher ✅
- [x] Día 1 (continuación): BufferManager ✅

### Semana 2
- [ ] Día 4-5: AudioAnalyzer
- [ ] Día 6-7: ChatAnalyzer

### Semana 3
- [ ] Día 8-10: EventCorrelator
- [ ] Día 11-13: ClipGenerator

### Semana 4
- [ ] Día 14-16: Integration completa
- [ ] Día 17-18: Testing con stream real
- [ ] Día 19-20: Refinamiento y ajustes

**Total:** 4 semanas para MVP funcional (si trabajamos full-time)

---

## Después del MVP (NO incluido)

### Fase 2: Edición Automática (4-6 semanas)
- ❌ Crop vertical (9:16)
- ❌ Zoom dinámico
- ❌ Subtítulos con Whisper
- ❌ Normalización de audio

### Fase 3: Multi-Plataforma (4-6 semanas)
- ❌ Publisher de YouTube Shorts
- ❌ Publisher de TikTok
- ❌ Publisher de Instagram Reels
- ❌ Publisher de Facebook Reels

### Fase 4: SaaS (6-8 semanas)
- ❌ Multi-tenant
- ❌ Authentication
- ❌ Billing
- ❌ Dashboard web

---

## Próximos 3 Componentes Críticos

### 1. AudioAnalyzer (URGENTE)
**Sin esto:** No detectamos momentos relevantes
**Complejidad:** Media-Alta
**Impacto:** Crítico para detección de highlights
**Prioridad:** 🔴 ALTA - Siguiente componente

### 2. ChatAnalyzer (ALTA PRIORIDAD)
**Sin esto:** Solo tenemos audio, menos preciso
**Complejidad:** Media-Alta
**Impacto:** Mejora precisión significativamente
**Prioridad:** 🔴 ALTA

### 3. EventCorrelator (MEDIA PRIORIDAD)
**Sin esto:** No combinamos señales para generar eventos
**Complejidad:** Media
**Impacto:** Une audio + chat para detectar momentos
**Prioridad:** 🟡 MEDIA

---

## Criterios de Éxito del MVP

Para considerar el MVP "completo" necesitamos:

- [ ] ✅ Capturar stream 3+ horas sin crashes
- [ ] ✅ Detectar 5-10 momentos relevantes por stream
- [ ] ✅ Generar clips de 20-40s automáticamente
- [ ] ✅ Precisión > 60% (manual review)
- [ ] ✅ Clips guardados correctamente
- [ ] ✅ Sistema corre 24/7 sin intervención

**Actualmente solo tenemos la captura funcionando.**

---

## Preguntas Importantes

### ¿Cuándo tendremos MVP funcional?
**Estimación conservadora:** 4 semanas de trabajo full-time
**Estimación optimista:** 2-3 semanas si no hay blockers

### ¿Qué podemos hacer ahora?
1. **Seguir desarrollando:** BufferManager es lo siguiente
2. **Validar captura:** Dejar capturando 24h para ver estabilidad
3. **Planear AudioAnalyzer:** Investigar cómo analizar audio con FFmpeg

### ¿Cuál es el componente más crítico?
**BufferManager.** Sin él:
- El disco se llena
- No podemos extraer clips del pasado
- No podemos implementar EventCorrelator ni ClipGenerator

---

## Recomendación

**Próximos pasos sugeridos:**

1. **AHORA (Día 1 cont.):** Implementar AudioAnalyzer básico (solo picos de RMS)
2. **Días 2-3:** Integrar Audio con BufferManager + testing
3. **Días 4-5:** ChatAnalyzer (conexión a Pusher + spike detection)
4. **Semana 2:** EventCorrelator básico (combinar audio + chat)
5. **Semana 2-3:** ClipGenerator + primera generación de clips

**Con BufferManager completado, estamos adelantados. Podríamos tener clips generándose automáticamente en 1.5-2 semanas.**

---

## Estado Actual

```
HOY tenemos:
✅ Sistema que captura streams 24/7
✅ Segmentos guardados cada 2s
✅ Buffer circular de 10 minutos funcional
✅ Cleanup automático de segmentos viejos
✅ API para extraer rangos de tiempo
✅ Logs profesionales
✅ Base sólida para continuar

FALTA:
⏳ Detección de momentos (Audio + Chat)
⏳ Correlación de eventos
⏳ Generación de clips
```

---

**Siguiente paso lógico:** AudioAnalyzer
**Tiempo estimado:** 2-3 días
**Blocker:** No, podemos comenzar ahora
**Progreso:** 40% del MVP completado en Día 1 🚀
