# Chillin Wings · Menú digital

Menú en línea de Chillin Wings (Nogales, Sonora, desde 2010): React + Tailwind v4, publicado en GitHub Pages.

- `/` — el menú: paquetes, wings, salsas, sides, postres, bebidas y sucursales con mapa. Cada producto se puede ver por dentro ("Ver qué lleva") y pedir para llevar: el pedido se arma en el teléfono y se manda por WhatsApp a la sucursal elegida.
- `/v2/` — versión 2: HTML estático (Hallmark, tema Sticker).

## Dónde se cambia qué

- **Precios, platillos y salsas:** en la hoja de Google "Chillin Wings · Menú". La página la lee al abrir; precio vacío = "En sucursal", `no` en la columna Visible lo oculta. Si la hoja falla, se usa el menú guardado en `src/menu.ts`.
- **Fotos:** `public/img/menu` (miniaturas por nombre exacto del producto, en `src/menu.ts`), `public/img/productos` ("Ver qué lleva"), `public/img/salsas` (vasitos). Al cambiar una foto, sube el `?v=` en `src/menu.ts`.
- **Sucursales, horarios y WhatsApp:** `src/menu.ts`.

## Correr en local

```sh
npm install
npm run dev
```

Abre http://localhost:5173/chillin-wings-menu/

`npm test` prueba la lectura de precios de la hoja y el mensaje del pedido.

## Publicar

Cada push a `main` corre las pruebas, construye y publica en GitHub Pages (`.github/workflows/deploy.yml`).
