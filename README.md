# AiBot - Automated Stream Clipping System

Sistema automatizado de detección, clipping, edición y publicación de streams.

## Estado Actual

**Fase:** MVP - Proof of Concept
**Plataforma:** Kick
**Timeline:** 8 semanas

## Quick Start

### 1. Prerrequisitos

- Node.js 18+
- FFmpeg (ver docs/QUICK-START-KICK.md para instalación)
- Canal de Kick

### 2. Instalación

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env y añadir tu canal de Kick
```

### 3. Probar Kick API

```bash
# Compilar TypeScript
npm run build

# Ejecutar test
npm run test:kick
```

Si tu canal está en vivo, deberías ver el HLS URL del stream.

## Documentación

Toda la documentación está en `docs/`:

- **EXECUTIVE-SUMMARY.md** - Resumen ejecutivo del proyecto
- **QUICK-START-KICK.md** - Guía de inicio rápido
- **07-KICK-IMPLEMENTATION.md** - Detalles técnicos de Kick
- **04-ROADMAP.md** - Roadmap completo de 4 fases

## Estructura del Proyecto

```
├── docs/              # Documentación estratégica y técnica
├── src/
│   ├── core/         # Orchestrator, config, logger
│   ├── detection/    # Stream detector, analyzers
│   ├── capture/      # HLS fetcher, buffer manager
│   └── processing/   # Event correlator, clip generator
├── data/
│   ├── buffers/      # Buffer temporal de segmentos
│   └── clips/        # Clips generados
├── logs/             # Logs del sistema
└── config/           # Archivos de configuración
```

## Próximos Pasos

1. Instalar FFmpeg (si aún no está instalado)
2. Configurar tu canal de Kick en .env
3. Ejecutar test con `npm run test:kick`
4. Si funciona, continuar con StreamDetector

## Licencia

MIT
