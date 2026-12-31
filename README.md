# Chillin Wings · Menú digital

Menú en línea de Chillin Wings (Nogales, Sonora, desde 2010): React + Tailwind v4, publicado en GitHub Pages.

- `/` — el menú: paquetes, wings, salsas, sides, postres, bebidas y sucursales con mapa. Cada producto se puede ver por dentro ("Ver qué lleva") y pedir: el pedido se arma en el teléfono. A domicilio se manda por WhatsApp al número de la sucursal principal (el único), con la dirección y la sucursal más cercana; para recoger, el cliente llama a su sucursal más cercana. La más cercana sale del GPS o, si no lo da, de la dirección que escribe (se busca en Photon/OpenStreetMap, sin el número de casa).
- `/v2/` — versión 2: HTML estático (Hallmark, tema Sticker).

## Dónde se cambia qué

- **Aviso de privacidad:** el texto está en `src/privacidad.tsx` y se abre en `?privacidad`. El nombre, domicilio y correo del responsable van en `RESPONSABLE`, en `src/menu.ts`; lo pendiente se ve marcado en amarillo.
- **Precios, platillos y salsas:** en la hoja de Google "Chillin Wings · Menú". La página la lee al abrir; precio vacío = "En sucursal", `no` en la columna Visible lo oculta. Una descripción con `½ orden $55` o `3 × $70` agrega un botón con ese precio. Las columnas Jarra (sí/no) y Precio jarra muestran ese precio en la bebida; la jarra no se puede agregar al pedido. En las bebidas, lo demás de la descripción (sabores, por ejemplo) se lee bajo el nombre. Si la hoja falla, se usa el menú guardado en `src/menu.ts`.
- **Fotos desde la hoja:** en la columna Foto se pega el link de una foto de Google Drive (compartida con "Cualquier persona con el enlace"). Sirve en paquetes, sides, postres y bebidas; vacía o si no carga = la foto del sitio. "Ver qué lleva" conserva la suya.
- **Fotos del sitio:** `public/img/menu` (miniaturas por nombre exacto del producto, en `src/menu.ts`), `public/img/productos` ("Ver qué lleva"), `public/img/ingredientes` (lo que lleva cada uno), `public/img/salsas` (vasitos). Al cambiar una foto, sube el `?v=` en `src/menu.ts`.
- **Sucursales, horarios y WhatsApp:** `src/menu.ts`.

## Google

La dirección principal es la de Vercel; la copia de GitHub Pages se lo dice a Google (`canonical`). Al construir, el menú va escrito en el HTML con los precios que tenga la hoja en ese momento, junto con los datos de cada sucursal (`src/previo.tsx`). `/v2/` va marcada para que no salga en las búsquedas. Si hay dominio propio, cambia la dirección en `index.html`, `src/previo.tsx`, `public/robots.txt` y `public/sitemap.xml`.

## Correr en local

```sh
npm install
npm run dev
```

Abre http://localhost:5173/chillin-wings-menu/

`npm test` prueba la lectura de precios de la hoja y el mensaje del pedido.

## Publicar

Cada push a `main` corre las pruebas, construye y publica en GitHub Pages (`.github/workflows/deploy.yml`).
