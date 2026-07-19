# Aniversario lunar 🌙

Página de aniversario: cada mes juntos es una luna llena. Se actualiza sola
cada día y celebra con confeti cuando llega la fecha exacta.

## Probarla en tu computador (opcional)

Necesitas [Node.js](https://nodejs.org) instalado.

```bash
npm install
npm run dev
```

Abre la URL que muestre la terminal (normalmente `http://localhost:5173`).

## Subirla a Render (para compartirla con tu pareja)

Render despliega desde un repositorio de Git, así que el camino más simple es:

### 1. Sube esta carpeta a GitHub

1. Crea una cuenta en [github.com](https://github.com) si no tienes una.
2. Crea un repositorio nuevo (puede ser privado), por ejemplo `aniversario`.
3. Sube todos estos archivos al repositorio. La forma más fácil sin usar la
   terminal: en la página del repo, botón **Add file → Upload files**,
   arrastra toda la carpeta y confirma el commit.

### 2. Conecta el repositorio en Render

1. Entra a [render.com](https://render.com) y crea una cuenta (puedes
   entrar directo con tu cuenta de GitHub).
2. Clic en **New +** → **Static Site**.
3. Elige el repositorio que acabas de subir.
4. Render debería detectar automáticamente el archivo `render.yaml` y
   completar los campos solos. Si no, complétalos así:
   - **Build Command:** `npm install && npm run build`
   - **Publish directory:** `dist`
5. Clic en **Create Static Site**.

En un par de minutos Render te da una URL pública como
`https://aniversario-lunar.onrender.com` — esa es la que le compartes a tu
pareja.

### 3. Cada vez que quieras cambiar algo

Edita el archivo, sube el cambio a GitHub (nuevo commit), y Render vuelve a
publicar la página automáticamente.

## Personalizar

Al abrir la página por primera vez se muestra el panel de ajustes (ícono
⚙ arriba a la derecha) para poner:

- la fecha real en que empezaron,
- los dos nombres.

Esos datos quedan guardados en el navegador de quien visite la página
(usando `localStorage`), así que cada persona que la abra en su propio
teléfono o computador puede tener su fecha configurada, y no se pierde al
cerrar la pestaña.
