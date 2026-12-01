# ATLAS ONE

Aplicación web para aprender disciplinas de forma estructurada: mapa de conocimiento, sesiones basadas en recuperación activa, práctica con corrección automática, repaso espaciado y una capa de exploración que hace que estudiar enganche.

- **Para agentes de IA:** empezá por [`AGENTS.md`](./AGENTS.md).
- **Para personas:** la documentación está en [`docs/`](./docs).

## Inicio rápido

```bash
pnpm install
pnpm content:build
pnpm dev
```

## Estructura de la documentación

```
docs/
├── 00-vision/        qué es el producto y en qué evidencia se apoya
├── 01-product/       módulos, alcance del MVP y hoja de ruta
├── 02-architecture/  arquitectura, stack, estructura de carpetas y modelo de datos
├── 03-content/       formato de los territorios y cómo se crean
├── 04-engineering/   convenciones de código y forma de trabajo
├── 05-learning/      guías de lectura del código, una por fase
└── adr/              registro de decisiones de arquitectura
```
