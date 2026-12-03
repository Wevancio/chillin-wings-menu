# Chillin Wings · Menú digital

Demo del menú de Chillin Wings (Nogales, Sonora, desde 2010).

- `/` — versión 1: React + Tailwind v4, fondo animado GradientWaves.
- `/v2/` — versión 2: HTML estático (Hallmark, tema Sticker).

Los datos del menú viven en `src/menu.ts`; las fotos son recortes de la carta impresa (`public/img`).

## Correr en local

```sh
npm install
npm run dev
```

Abre http://localhost:5173/chillin-wings-menu/

## Publicar

Cada push a `main` construye y publica en GitHub Pages (`.github/workflows/deploy.yml`).
