# Control de Actividades — La Estación Media

Dashboard estático (HTML/CSS/JS puro, sin backend) para llevar el control de
actividades de cada cliente y medir el cumplimiento con semáforo
(🟢 a tiempo / 🔴 atrasada / 🟡 pendiente). Se hospeda gratis en GitHub Pages
y lee/escribe directamente sobre una Google Sheet en tu Drive.

La Sheet y las carpetas de entregables por cliente ya fueron creadas en tu
Drive:

- **Sheet:** `Control de Actividades - La Estación Media`
- **Carpetas de entregables:** Constructora Equilátero, Clínica Dr. Luis
  Lasso, John Barreto MD (dentro de "La Estación Media - Control de
  Clientes")

Los links exactos están en `config.js`.

## Cómo funciona

- Inicias sesión con tu cuenta de Google (la misma que es dueña de la
  Sheet) directamente en el navegador.
- La página lee las filas de la Sheet y arma una tarjeta por cliente con
  sus actividades y el conteo de cumplimiento.
- Puedes agregar o editar actividades desde la interfaz — los cambios se
  escriben directo en la Sheet (también puedes seguir editándola a mano
  desde Google Sheets, ambas vías conviven).
- Si una actividad sigue en "Pendiente" y ya pasó su fecha planeada, se
  muestra automáticamente en rojo ("Atrasada") sin que tengas que
  actualizarla a mano.
- No hay servidor ni base de datos propia: todo el estado vive en tu
  Google Sheet, y el sitio es 100% estático (por eso funciona en GitHub
  Pages).

## Puesta en marcha (una sola vez)

### 1. Crear el repositorio en GitHub

1. Entra a [github.com/new](https://github.com/new) y crea un repositorio
   nuevo (puede ser público — no lleva ninguna contraseña ni llave
   secreta, solo un Client ID que es seguro de publicar).
2. Sube estos 5 archivos a la raíz del repo: `index.html`, `style.css`,
   `app.js`, `config.js`, `README.md`. Puedes arrastrarlos directamente
   en la interfaz web de GitHub ("Add file" → "Upload files").

### 2. Activar GitHub Pages

1. En el repo, ve a **Settings → Pages**.
2. En "Source" elige la rama `main` y la carpeta `/ (root)`.
3. Guarda. En 1–2 minutos tu sitio queda disponible en:
   `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`

### 3. Crear las credenciales de Google (Client ID)

1. Ve a [console.cloud.google.com](https://console.cloud.google.com/) y
   crea un proyecto nuevo (ej. "Control Actividades LEM").
2. Ve a **APIs y servicios → Biblioteca**, busca **Google Sheets API** y
   actívala.
3. Ve a **APIs y servicios → Pantalla de consentimiento OAuth**:
   - Tipo de usuario: **Externo**.
   - Completa el nombre de la app y tu correo.
   - En "Usuarios de prueba" agrega tu propio correo
     (`creamasimpacta@gmail.com`) — mientras la app esté en modo Prueba,
     solo esos correos pueden iniciar sesión.
4. Ve a **APIs y servicios → Credenciales → Crear credenciales → ID de
   cliente de OAuth**:
   - Tipo de aplicación: **Aplicación web**.
   - En "Orígenes de JavaScript autorizados" agrega la URL de tu GitHub
     Pages del paso 2, por ejemplo:
     `https://TU-USUARIO.github.io`
   - Crea y copia el **Client ID** generado (termina en
     `.apps.googleusercontent.com`).

### 4. Configurar el sitio

1. Abre `config.js` en el repo (editar directo en GitHub o localmente).
2. Reemplaza `PEGA_AQUI_TU_CLIENT_ID.apps.googleusercontent.com` con el
   Client ID que copiaste.
3. Guarda / haz commit. GitHub Pages se actualiza solo en 1–2 minutos.

### 5. Usar el dashboard

1. Abre la URL de GitHub Pages.
2. Click en **"Iniciar sesión con Google"** y entra con
   `creamasimpacta@gmail.com`.
3. Verás las tarjetas de tus clientes con sus actividades y el semáforo
   de cumplimiento. Usa **"+ Nueva actividad"** para agregar y click en
   **"Editar"** sobre cualquier fila para actualizar estado o fechas.

## Agregar un cliente nuevo más adelante

1. Crea su carpeta de entregables en Drive (dentro de "La Estación Media
   - Control de Clientes") y copia el link de la carpeta.
2. En `config.js`, agrega un objeto nuevo al arreglo `CLIENTS`:
   ```js
   {
     name: "Nombre del cliente",
     driveFolderUrl: "https://drive.google.com/drive/folders/...",
   }
   ```
3. Guarda / commit. La próxima vez que agregues una actividad para ese
   cliente desde el dashboard, aparecerá su tarjeta automáticamente.

## Notas de seguridad

- El `Client ID` en `config.js` no es secreto — es normal y seguro que
  esté visible en un repo público; Google lo diseñó para vivir en código
  del navegador.
- Lo que sí protege tus datos es que la Sheet solo la puedes editar tú
  (o quien invites explícitamente desde Google Drive) — el sitio nunca
  guarda ni expone tu sesión de Google a nadie más.
- Si algún día quieres cerrar el acceso, basta con revocar el acceso de
  la app OAuth desde
  [myaccount.google.com/permissions](https://myaccount.google.com/permissions).
