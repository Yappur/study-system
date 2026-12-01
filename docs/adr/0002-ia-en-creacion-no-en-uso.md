# 0002 — La IA trabaja al crear contenido, no al estudiar

- Estado: aceptado
- Fecha: 2026-12-01

## Contexto

Integrar un modelo de IA que genere explicaciones y ejercicios para cada usuario en tiempo real tiene tres problemas:

1. **Costo:** cada usuario nuevo suma consumo de API.
2. **Fricción:** pedirle al usuario su propia clave de API o un conector (MCP) excluye a la mayoría del público.
3. **Calidad:** el contenido generado en el momento no se puede revisar y puede contener errores.

Los modelos locales (Ollama) no son una opción para el público general por requisitos de hardware.

## Decisión

- El contenido (territorios) se genera **una vez**, con IA (Claude Code), se valida automáticamente, se revisa a mano y se publica como datos estáticos.
- La app funciona completa sin IA en tiempo de uso. La corrección es determinista.
- La IA en tiempo de uso es una **mejora opcional**, en el módulo `assist`:
  - IA integrada del navegador, cuando el dispositivo la soporte (fase 3).
  - Traspaso de contexto a un chat externo con un clic.
  - Conector MCP para usuarios avanzados (futuro, no prioritario).
- Si en el futuro hay un plan pago, un tutor IA del lado del servidor se paga con esa suscripción.

## Consecuencias

**Se gana**
- Costo de IA por usuario: cero.
- Contenido revisado y confiable.
- Sin configuración para el usuario.
- Respuesta instantánea y offline.

**Se pierde**
- No se puede prometer «aprendé cualquier tema»: el catálogo crece de a un territorio curado.
- No hay tutor conversacional integrado para todos.
- La corrección de explicaciones libres es por autoevaluación, menos precisa que una corrección experta.

## Alternativas consideradas

- **API paga integrada:** costo creciente y dependencia de un proveedor.
- **El usuario trae su clave de API:** demasiada fricción para el público general.
- **Modelos locales (Ollama):** requieren hardware que la mayoría no tiene.
- **Conector MCP como experiencia principal:** excelente para usuarios técnicos, inviable para el público general.
