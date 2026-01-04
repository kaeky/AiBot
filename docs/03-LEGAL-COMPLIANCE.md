# Cumplimiento Legal y Términos de Servicio

## Estado: REVISIÓN PENDIENTE

---

## 1. Términos de Servicio de Plataformas

### 1.1 Twitch
**ToS:** https://www.twitch.tv/p/legal/terms-of-service/

#### Cláusulas Relevantes a Verificar:
- [ ] Scraping y automatización
- [ ] Descarga de contenido
- [ ] Re-distribución de contenido
- [ ] Uso de APIs no documentadas
- [ ] Límites de rate

**Preguntas críticas:**
- ¿Twitch permite descargar streams para procesamiento automatizado?
- ¿Requiere consentimiento del broadcaster?
- ¿La publicación de clips derivados viola algún término?

### 1.2 Kick
**ToS:** https://kick.com/terms

#### Cláusulas Relevantes a Verificar:
- [ ] Automatización y bots
- [ ] Captura de streams
- [ ] Re-uso de contenido

**Nota:** Kick no tiene API oficial, scraping puede ser problemático.

### 1.3 YouTube (Destino de Publicación)
**ToS:** https://www.youtube.com/t/terms

#### Cláusulas Relevantes:
- [ ] Subida automatizada vía API
- [ ] Derechos de contenido
- [ ] Spam y manipulación

**API:** YouTube Data API v3 permite uploads automatizados con quotas

### 1.4 TikTok (Destino de Publicación)
**ToS:** https://www.tiktok.com/legal/terms-of-service

#### Cláusulas Relevantes:
- [ ] Upload automatizado
- [ ] Bots y automatización
- [ ] Content API

**Nota:** TikTok tiene restricciones estrictas contra automatización no autorizada

---

## 2. Propiedad Intelectual

### 2.1 Derechos de Autor
**Pregunta clave:** ¿Quién es el dueño del contenido del stream?

Escenarios:
1. **Tu propio stream:** Tienes todos los derechos
2. **Stream de terceros con permiso:** Requiere acuerdo explícito
3. **Stream de terceros sin permiso:** RIESGO LEGAL ALTO

### 2.2 DMCA y Content ID
- YouTube Content ID puede reclamar clips con música/contenido protegido
- Twitch tiene sistema de strikes por copyright
- Responsabilidad del uploader

### 2.3 Fair Use (Uso Justo)
Factores para Fair Use en USA:
1. Propósito (comercial vs educativo)
2. Naturaleza del trabajo original
3. Cantidad usada
4. Efecto en el mercado

**Nota:** Fair Use es defensa legal, no protección automática

---

## 3. Privacidad y Datos Personales

### 3.1 GDPR (Europa)
Si procesas datos de usuarios EU:
- [ ] Consentimiento explícito
- [ ] Derecho al olvido
- [ ] Transparencia en uso de datos
- [ ] Seguridad de datos

### 3.2 CCPA (California)
Si tienes usuarios de California:
- [ ] Disclosure de datos recolectados
- [ ] Opt-out de venta de datos

### 3.3 Chat Logs
**Riesgo:** Chat puede contener:
- Nombres de usuario
- Información personal compartida
- Conversaciones privadas

**Mitigación:**
- No almacenar mensajes completos
- Solo métricas agregadas
- Anonimización

---

## 4. Licencias de Software

### 4.1 FFmpeg
- **Licencia:** LGPL 2.1+ o GPL 2+
- **Implicación:** Si distribuyes binarios modificados, debes liberar código
- **Solución:** Usar FFmpeg como herramienta externa (no linking)

### 4.2 Otras Dependencias
Verificar licencias de:
- [ ] Librerías de Node.js
- [ ] Modelos de IA (si usas)
- [ ] Frameworks de UI

---

## 5. Modelo de Consentimiento

### Escenario A: Uso Personal
- Tus propios streams
- No requiere consentimiento de terceros
- Menor riesgo legal

### Escenario B: SaaS para Streamers
- Streamer instala/autoriza el sistema
- Consentimiento explícito en TOS propios
- Responsabilidad compartida

### Escenario C: Servicio de Terceros
- Capturas streams sin autorización
- **RIESGO LEGAL MUY ALTO**
- No recomendado

---

## 6. Riesgos Legales Identificados

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Violación ToS Twitch | Alta | Ban permanente | Verificar ToS, usar API oficial |
| Violación ToS Kick | Media | Ban de cuenta | Evitar scraping agresivo |
| DMCA strike | Media | Pérdida de canal | Filtrar contenido protegido |
| Demanda copyright | Baja | Legal/$$$ | Solo contenido propio o autorizado |
| Violación GDPR | Baja | Multas | No almacenar datos personales |

---

## 7. Estrategia de Cumplimiento Recomendada

### Fase MVP (Recomendación)
1. **Solo tus propios streams** (elimina 90% de riesgos legales)
2. Usar APIs oficiales donde existan
3. No almacenar chat logs completos
4. No publicar automáticamente (revisión manual)

### Fase Escalamiento
1. Implementar sistema de consentimiento
2. Consultar con abogado especializado en IP digital
3. TOS claros y completos
4. Sistema de DMCA takedown

---

## 8. Checklist Pre-Launch

- [ ] ToS de Twitch revisado por legal
- [ ] ToS de Kick revisado por legal
- [ ] Política de privacidad escrita
- [ ] Términos de servicio propios
- [ ] Sistema de consentimiento implementado
- [ ] Proceso de DMCA takedown
- [ ] Disclaimers apropiados

---

## 9. Recursos Legales

- **Twitch Developer Agreement:** https://dev.twitch.tv/docs/
- **EFF Fair Use:** https://www.eff.org/issues/intellectual-property/fair-use
- **GDPR Compliance:** https://gdpr.eu/

---

## 10. Recomendación Final

**ROJO:** No proceder sin revisión legal si planeas:
- Capturar streams de terceros sin consentimiento
- Ofrecer como SaaS público
- Monetizar directamente

**AMARILLO:** Proceder con precaución si:
- Solo usas tus propios streams
- Herramienta interna sin distribución
- No hay monetización

**VERDE:** Relativamente seguro si:
- Solo procesamiento local
- Contenido 100% propio
- No publicación automática
- No distribución de software

---

**PRÓXIMO PASO:** Responder preguntas estratégicas en `00-STRATEGIC-QUESTIONS.md` para determinar modelo legal apropiado.
