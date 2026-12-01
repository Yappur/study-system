# 0001 — Local-first con diario de eventos

- Estado: aceptado
- Fecha: 2026-12-01

## Contexto

Estudiar exige respuestas instantáneas: cada ejercicio se corrige y registra en el momento. El público objetivo usa celulares de gama media y conexiones irregulares. Además, el proyecto no tiene presupuesto para infraestructura que escale con los usuarios.

## Decisión

- Los datos del usuario se guardan primero en su dispositivo (IndexedDB).
- Se guardan como un **diario de eventos inmutables**, no como estado mutable.
- Todo estado (dominio, repasos, racha) es una **proyección** derivada del diario.
- El servidor, cuando exista, solo sincroniza eventos.

## Consecuencias

**Se gana**
- Latencia cero al estudiar y funcionamiento offline completo.
- Costo de servidor mínimo: sin cuenta, el servidor no hace nada.
- Sincronización sin conflictos: los eventos inmutables con UUIDv7 se fusionan por unión.
- Auditoría: siempre se puede explicar por qué un objetivo figura como dominado.
- Cambiar una regla (por ejemplo, el umbral de dominio) se resuelve recalculando las proyecciones.

**Se pierde / queda más difícil**
- Hay que mantener proyecciones y su recálculo.
- Cambiar el formato de un evento exige versionarlo.
- El diario crece con el tiempo (estimado: unos pocos MB por año de uso intensivo, aceptable).
- Sin cuenta, si el usuario borra los datos del navegador pierde su progreso. Se mitiga con exportación del diario.

## Alternativas consideradas

- **Servidor como fuente de verdad (CRUD clásico):** cada respuesta necesita red, la latencia empeora la experiencia y el costo escala con los usuarios.
- **Estado mutable local + sincronización:** genera conflictos entre dispositivos difíciles de resolver.
