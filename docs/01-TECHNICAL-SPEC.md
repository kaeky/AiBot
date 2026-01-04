# Especificación Técnica Inicial

## 1. Visión General

Sistema automatizado capaz de:
- Detectar streams en vivo (Kick y Twitch)
- Capturar video, audio y chat en tiempo real
- Detectar momentos relevantes
- Generar clips cortos automáticamente
- Crear videos largos tipo highlights
- Editar y publicar contenido sin intervención humana

### Características del Sistema
- Automático
- Escalable
- Modular
- Eficiente en costos

**Entorno inicial:** Local (PC de alto rendimiento)
**Migración futura:** Cloud

---

## 2. Objetivos

### Objetivo Principal
Construir un pipeline automático que transforme streams en vivo en contenido reutilizable (shorts, clips y highlights).

### Objetivos Secundarios
- Funcionar sin interacción del streamer
- Operar en tiempo real o casi real
- Soportar múltiples streams simultáneos
- Minimizar costos operativos
- Ser agnóstico a la plataforma

---

## 3. Alcance

### Incluido
- Kick y Twitch
- Streams públicos
- Captura HLS
- Análisis de audio y chat
- Edición automática básica
- Publicación automática

### No Incluido (fase inicial)
- Dashboards de usuario
- IA avanzada de comprensión semántica
- Moderación de contenido
- Monetización

---

## 4. Infraestructura

### Hardware Local
- **CPU:** Ryzen 9 7900X3D
- **GPU:** RTX 3070 (NVENC)
- **RAM:** 128 GB DDR5
- **Almacenamiento:** NVMe + SSD
- **Red:** 1 Gbps

### Sistema Operativo
- Windows + WSL2 (Ubuntu)

### Software Base
- Node.js 18+
- TypeScript
- FFmpeg
- Redis (opcional)
- Git

---

## 5. Arquitectura General

```
[ Kick | Twitch ]
        ↓
[ Stream Detector ]
        ↓
[ HLS Segment Fetcher ]
        ↓
[ Buffer Manager ]
        ↓
[ Audio Analyzer ]   [ Chat Analyzer ]
        ↓               ↓
        [ Event Correlator ]
                ↓
        [ Clip Generator ]
                ↓
        [ Editor (GPU) ]
                ↓
        [ Storage ]
                ↓
        [ Publisher ]
```

**Principio:** Cada componente es desacoplado y comunicable vía eventos o colas.

---

## 6. Componentes

### 6.1 Stream Detector
**Función:** Detectar cuándo un canal inicia/finaliza stream

- **Twitch:** Polling API
- **Kick:** Polling (sin API oficial)

**Output:**
```
STREAM_ONLINE
STREAM_OFFLINE
```

### 6.2 HLS Segment Fetcher
**Función:**
- Descargar playlists `.m3u8`
- Detectar nuevos segmentos `.ts`
- Guardarlos temporalmente

**Herramienta:** FFmpeg

### 6.3 Buffer Manager
**Función:**
- Mantener un buffer circular de segmentos
- Ventana típica: 3-10 minutos

**Estrategia:**
- Almacenamiento: RAM o NVMe
- Borrado automático de segmentos viejos

### 6.4 Chat Analyzer
**Función:** Analizar actividad del chat en tiempo real

**Métricas:**
- Mensajes/segundo
- Emojis
- Caps
- Repeticiones

### 6.5 Audio Analyzer
**Función:** Detectar picos de audio

**Métricas:**
- RMS (Root Mean Square)
- Variación RMS

### 6.6 Event Correlator
**Función:** Unificar señales para detectar momentos relevantes

**Regla base:**
```
Audio spike + Chat spike ± ventana temporal
```

**Output:**
```
MOMENTO_INTERESANTE(timestamp)
```

### 6.7 Clip Generator
**Función:**
- Esperar post-roll
- Extraer rango del buffer
- Concatenar segmentos
- Generar clip crudo

**Duración típica:** 20-40s

### 6.8 Editor Automático
**Función:** Editar clips de forma determinista

**Procesos:**
- Crop vertical (9:16)
- Zoom dinámico
- Normalización de audio
- Texto simple

**Aceleración:** GPU (NVENC)

### 6.9 Storage
**Estrategia de retención:**
- Segmentos: minutos
- Clips crudos: horas
- Clips finales: días
- Publicados: indefinido

### 6.10 Publisher
**Función:**
- Subir contenido automáticamente
- Manejar retries
- Registrar IDs

---

## 7. Flujos Principales

### Flujo 1: Stream → Clip
```
Stream Online
→ Captura HLS
→ Buffer
→ Análisis
→ Evento
→ Clip
→ Edición
→ Publicación
```

### Flujo 2: Stream → Video Largo
```
Stream Finaliza
→ Recolectar clips
→ Filtrar
→ Concatenar
→ Render
→ Publicar
```

---

## 8. Procesos Asíncronos

Componentes que operan en paralelo:
- Captura de segmentos
- Análisis de audio
- Edición
- Publicación

**Estrategia:** Uso de colas para desacoplar cargas

---

## 9. Costos Operativos (Local)

| Recurso      | Costo         |
|--------------|---------------|
| Hardware     | 0 (existente) |
| Electricidad | Bajo          |
| Internet     | Incluido      |
| Software     | 0             |

**Costo mensual adicional:** $0

---

## 10. Escalabilidad

- **1-2 streams:** Trivial
- **4-5 streams:** Estable
- **8+ streams:** Optimización necesaria

### Migración Futura
- VPS para captura
- GPU cloud para edición

---

## 11. Riesgos Técnicos

| Riesgo                          | Mitigación              |
|---------------------------------|-------------------------|
| Cambios en HLS de plataformas   | Watchdogs               |
| Rate limits                     | Logs                    |
| Fugas de disco                  | Limpieza agresiva       |
| Procesos colgados               | Health checks           |

---

## 12. Roadmap Inicial

### Fase 1
- 1 stream Twitch
- Clips automáticos

### Fase 2
- Kick + Twitch
- Edición automática

### Fase 3
- Multi-stream
- Optimización

---

## 13. Conclusión

El sistema es técnicamente viable, escalable y ejecutable en entorno local de alto rendimiento.

**Mayor complejidad:** Gestión de streams en tiempo real y estabilidad del pipeline, no en el hardware.

**Próximo paso:** Validación estratégica y legal antes de iniciar desarrollo.
