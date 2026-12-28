# Manual de Despliegue en Hostinger — Control de Gastos (`control-gastos-v1`)

Guía paso a paso para desplegar en producción el **frontend (Angular 19)**, el **backend (Node.js + Express 5)** y la **base de datos (MySQL)** de `control-gastos-v1` en Hostinger.

---

## 1. Resumen del proyecto y requisitos críticos

Antes de iniciar, ten en cuenta estos comportamientos reales del código en producción:

| Componente | Tecnología | Ubicación en el repo | Salida / Arranque |
| --- | --- | --- | --- |
| **Frontend** | Angular 19 (`application` builder) | Raíz (`src/`) | `npm run build` → **`dist/control-gastos-v1/browser/`** |
| **Backend** | Node.js + Express 5 | `backend/` | `npm start` (`node src/server.js`) |
| **Base de datos** | MySQL (`mysql2/promise`) | `backend/src/db.sql` | Tablas `usuarios` y `gastos` |

### Aspectos obligatorios en producción

1. **Node.js 22 LTS** (recomendado; compatible con Express 5, `mysql2` y `node --test`).
2. **`JWT_SECRET` de al menos 32 caracteres:** con `NODE_ENV=production`, [`env.js`](backend/src/infrastructure/config/env.js) detiene el servidor si el secreto es más corto o falta.
3. **HTTPS obligatorio:** en producción, [`auth.controller.js`](backend/src/infrastructure/http/controllers/auth.controller.js) emite la cookie `token` con `httpOnly: true`, `secure: true` y `sameSite: 'lax'`. Sin HTTPS, el navegador no guardará ni enviará la cookie de sesión.
4. **`TRUST_PROXY=true`:** necesario al ejecutar Express detrás de Nginx o del proxy de Hostinger para que `express-rate-limit` identifique correctamente la IP del cliente.
5. **`CORS_ORIGIN` exacto:** debe incluir esquema y dominio **sin barra `/` final** (por ejemplo: `https://tudominio.com,https://www.tudominio.com`). El backend valida `Origin` tanto en `cors` como en las peticiones `POST`, `PUT`, `PATCH` y `DELETE` hacia `/api`.
6. **Rutas de la API:** [`src/environments/environment.ts`](src/environments/environment.ts) ya viene configurado con `apiUrl: '/api'`, pensado para servir frontend y backend bajo el **mismo dominio**. Si los despliegas en subdominios distintos (`tudominio.com` y `api.tudominio.com`), deberás cambiar `apiUrl` antes de compilar.
7. **Dependencias del backend:** las dependencias de producción de la API viven en `backend/package.json` (no en el `package.json` raíz).

---

## 2. ¿Qué opción de Hostinger elegir?

| Criterio | Opción A: **Hostinger VPS** (Recomendada) | Opción B: **Web / Cloud Hosting (hPanel)** |
| --- | --- | --- |
| **Arquitectura** | Mismo dominio: `https://tudominio.com` + `/api` (Nginx) | Dominio + subdominio: `https://tudominio.com` + `https://api.tudominio.com` |
| **Cambios al código** | Ninguno (`apiUrl: '/api'` funciona tal cual) | Editar `src/environments/environment.ts` y crear `.htaccess` |
| **Control de Node.js / MySQL** | Total (SSH, PM2, Nginx, MySQL local) | Gestionado desde hPanel (*Web App Node.js* y *Bases de datos*) |
| **Dificultad** | Media | Baja |
| **Ideal para** | Producción estable y control completo | Planes compartidos / Cloud que incluyan Node.js Web Apps |

> Si tu plan compartido **no** incluye soporte para aplicaciones Node.js, usa un **VPS** (Opción A).

---

## 3. Opción A: Despliegue en Hostinger VPS (Ubuntu + Nginx + PM2 + MySQL) — *Recomendada*

En esta arquitectura todo vive bajo el mismo dominio:
- `https://tudominio.com/` → Archivos estáticos de Angular (`/var/www/control-gastos/`)
- `https://tudominio.com/api/...` → Proxy inverso Nginx hacia Node.js (`http://127.0.0.1:3000`)
- MySQL corre localmente en `127.0.0.1:3306` (no expuesto a Internet).

### Paso 1. Apuntar tu dominio al VPS

En el panel DNS de Hostinger (o de tu registrador), crea los registros **A** apuntando a la IP pública de tu VPS:

| Tipo | Nombre | Apunta a |
| --- | --- | --- |
| `A` | `@` | `IP_DE_TU_VPS` |
| `A` | `www` | `IP_DE_TU_VPS` |

Verifica que el dominio resuelva correctamente antes de pedir el certificado SSL (Paso 9).

### Paso 2. Conectarse por SSH e instalar paquetes base

```bash
ssh root@IP_DE_TU_VPS
```

Actualiza el sistema e instala Nginx, MySQL, Git y Certbot:

```bash
apt update && apt upgrade -y
apt install -y curl git nginx mysql-server certbot python3-certbot-nginx
```

### Paso 3. Instalar Node.js 22 LTS y PM2

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
npm install -g pm2

# Verificar versiones
node -v
npm -v
pm2 -v
```

### Paso 4. Configurar MySQL e importar la base de datos

Asegura la instalación inicial de MySQL:

```bash
mysql_secure_installation
```

Entra a la consola de MySQL y crea un usuario dedicado para la aplicación (**evita usar `root` en `.env`**):

```bash
mysql -u root -p
```

Dentro de MySQL, ejecuta (cambia `TU_PASSWORD_SEGURA` por una contraseña fuerte):

```sql
CREATE DATABASE IF NOT EXISTS control_gastos
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

CREATE USER 'gastos_user'@'localhost' IDENTIFIED BY 'TU_PASSWORD_SEGURA';
GRANT ALL PRIVILEGES ON control_gastos.* TO 'gastos_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

*(Opcional)* En el Paso 5, después de subir el repositorio, importarás `backend/src/db.sql` para crear las tablas e índices.

### Paso 5. Subir el código del proyecto al VPS

Crea la carpeta de la aplicación y clona tu repositorio (o sube los archivos por SFTP/`scp`):

```bash
mkdir -p /var/www/control-gastos-src
cd /var/www/control-gastos-src
git clone https://github.com/TU_USUARIO/control-gastos-v1.git .
```

Importa el esquema SQL en MySQL:

```bash
mysql -u root -p < /var/www/control-gastos-src/backend/src/db.sql
```

Verifica que las tablas existan:

```bash
mysql -u gastos_user -p -D control_gastos -e "SHOW TABLES;"
```

Deberías ver `gastos` y `usuarios`.

### Paso 6. Configurar e iniciar el Backend con PM2

Instala solo dependencias de producción dentro de `backend/`:

```bash
cd /var/www/control-gastos-src/backend
npm ci --omit=dev
```

Genera un `JWT_SECRET` criptográfico (96 caracteres hexadecimales):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Crea el archivo `.env` de producción:

```bash
nano /var/www/control-gastos-src/backend/.env
```

Pega el siguiente contenido reemplazando los valores reales:

```env
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://tudominio.com,https://www.tudominio.com
TRUST_PROXY=true

JWT_SECRET=PEGA_AQUI_EL_SECRETO_DE_96_CARACTERES

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=gastos_user
DB_PASSWORD=TU_PASSWORD_SEGURA
DB_NAME=control_gastos
```

Protege el archivo `.env`:

```bash
chmod 600 /var/www/control-gastos-src/backend/.env
```

Inicia el servidor con PM2 y configúralo para arrancar automáticamente tras reinicios del VPS:

```bash
cd /var/www/control-gastos-src/backend
pm2 start src/server.js --name control-gastos-api
pm2 save
pm2 startup
```

> Ejecuta el comando adicional que te imprima `pm2 startup` en la terminal para habilitar el arranque automático.

Comprueba que esté corriendo y conectado a MySQL:

```bash
pm2 status
pm2 logs control-gastos-api --lines 20
curl http://127.0.0.1:3000/
```

Respuesta esperada: `{"mensaje":"API de Control de Gastos funcionando"}`.

> **Sobre `crear-usuario.js`:** ese script crea un usuario de prueba con contraseña conocida (`prueba@controlgastos.com` / `Prueba12345`). **No se recomienda ejecutarlo en producción.** Crea tu cuenta desde la pantalla `/registro`.

### Paso 7. Compilar y publicar el Frontend (Angular 19)

En un VPS pequeño (1–2 GB de RAM), `ng build` puede fallar por falta de memoria. Lo más seguro es **compilar en tu computadora local** y subir el resultado:

**En tu computadora local (PowerShell / terminal en la raíz del proyecto):**

```bash
npm ci
npm run build
```

Verifica que `src/environments/environment.ts` conserve:

```ts
export const environment = {
  production: true,
  apiUrl: '/api'
};
```

Los archivos finales a desplegar están en **`dist/control-gastos-v1/browser/`** (debe contener `index.html`, `favicon.ico`, `main-*.js`, `polyfills-*.js`, `styles-*.css`, `chunk-*.js`).

**En el VPS**, crea la carpeta pública:

```bash
mkdir -p /var/www/control-gastos
```

**Desde tu computadora local**, sube el contenido de `dist/control-gastos-v1/browser/` con `scp`:

```bash
scp -r dist/control-gastos-v1/browser/* root@IP_DE_TU_VPS:/var/www/control-gastos/
```

*(Si prefieres compilar directamente en el VPS y tienes al menos 2 GB de RAM, ejecuta `cd /var/www/control-gastos-src && npm ci && npm run build && rm -rf /var/www/control-gastos/* && cp -r dist/control-gastos-v1/browser/* /var/www/control-gastos/`.)*

Ajusta permisos en el VPS:

```bash
chown -R www-data:www-data /var/www/control-gastos
chmod -R 755 /var/www/control-gastos
```

### Paso 8. Configurar Nginx (SPA + Proxy inverso `/api/`)

Crea el archivo de sitio en Nginx:

```bash
nano /etc/nginx/sites-available/control-gastos
```

Contenido (reemplaza `tudominio.com` por tu dominio real):

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name tudominio.com www.tudominio.com;

    root /var/www/control-gastos;
    index index.html;

    server_tokens off;
    client_max_body_size 1m;

    # Compresión gzip
    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    # Proxy inverso hacia el backend Node.js (conserva el prefijo /api)
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }

    # Evitar caché agresivo en index.html para recibir nuevas versiones
    location = /index.html {
        add_header Cache-Control "no-store, no-cache, must-revalidate";
    }

    # Caché largo para archivos con hash generados por Angular
    location ~* \.(js|css|ico|png|jpg|jpeg|svg|webp|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    # Fallback SPA: permite recargar /login, /registro o /dashboard
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

> **Importante:** en `proxy_pass http://127.0.0.1:3000;` **no pongas `/` al final**. Así Nginx envía `/api/auth/login` tal cual al backend, que espera rutas bajo `/api/auth` y `/api/gastos`.

Activa el sitio y recarga Nginx:

```bash
ln -s /etc/nginx/sites-available/control-gastos /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

### Paso 9. Activar HTTPS (SSL gratis con Certbot)

```bash
certbot --nginx -d tudominio.com -d www.tudominio.com
```

Certbot modificará automáticamente Nginx para servir en el puerto `443` y redirigir `HTTP → HTTPS`. Verifica la renovación automática:

```bash
certbot renew --dry-run
```

### Paso 10. Configurar el firewall (UFW)

Permite únicamente SSH y tráfico web (los puertos `3000` y `3306` deben permanecer cerrados al exterior):

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
ufw status
```

---

## 4. Opción B: Despliegue en Hostinger Web / Cloud Hosting (hPanel)

Usa esta opción si tu plan de Hostinger es compartido o Cloud con soporte de **Node.js Web Apps** y **no** tienes un VPS.

Arquitectura resultante:
- **Frontend:** `https://tudominio.com` (archivos estáticos en `public_html/`)
- **Backend:** `https://api.tudominio.com` (aplicación Node.js en hPanel)
- **Base de datos:** MySQL gestionado desde hPanel (`localhost:3306`)

> Como `tudominio.com` y `api.tudominio.com` comparten el mismo dominio registrable y ambos usan **HTTPS**, la cookie `sameSite: 'lax'` sigue funcionando sin cambios en el backend.

### Paso 1. Crear la base de datos MySQL en hPanel

1. Entra a **hPanel → Sitios web → Administrar** (en tu dominio).
2. Ve a **Bases de datos → Gestión**.
3. Crea una nueva base de datos y usuario (anota los nombres **completos con el prefijo** que agrega Hostinger, por ejemplo `u123456789_control_gastos` y `u123456789_gastos_user`).
4. Abre **phpMyAdmin** sobre esa base de datos.

### Paso 2. Importar las tablas (omitir `CREATE DATABASE` y `USE`)

En hosting compartido / Cloud no suele permitirse ejecutar `CREATE DATABASE` ni `USE` desde SQL. Con la base de datos **ya seleccionada** en phpMyAdmin, puedes importar directamente el archivo listo [`deploy/hostinger-hpanel/db-hpanel.sql`](deploy/hostinger-hpanel/db-hpanel.sql) (pestaña **Importar**) o pegar su contenido en la pestaña **SQL**:

```sql
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gastos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    producto VARCHAR(150) NOT NULL,
    precio DECIMAL(12,2) NOT NULL,
    descripcion TEXT,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_gastos_usuario (usuario_id),
    INDEX idx_gastos_usuario_fecha (usuario_id, fecha_registro, id),
    CONSTRAINT fk_gastos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE
);
```

### Paso 3. Desplegar el Backend en `api.tudominio.com`

1. En **hPanel → Sitios web → Agregar sitio web** (el flujo de **Node.js / Web App** — *"Push your code, we host it"*), crea la aplicación vinculada al subdominio `api.tudominio.com`.
2. **Fuente del código:**
   - **Opción GitHub / GitLab:** conecta tu repositorio e indica `backend` como directorio raíz si el asistente lo permite.
   - **Opción `.zip`:** comprime el **contenido interno** de la carpeta `backend/` para que `package.json` quede en la **raíz del `.zip`** (no dentro de una subcarpeta `backend/`). **Excluye** `node_modules/`, `.git/` y `.env` (sí puedes dejar `.env.example` para que hPanel detecte los nombres de variables).
3. **Configuración de ejecución:**
   - **Versión de Node.js:** `22` LTS (recomendado) o `20` LTS.
   - **Comando de instalación:** `npm install` (o `npm ci --omit=dev`).
   - **Comando de inicio:** `npm start` (ejecuta `node src/server.js`).
   - *(Opcional)* Si el detector de hPanel te exige declarar la versión en `package.json`, agrega `"engines": { "node": ">=20.0.0" }` en `backend/package.json`.
4. **Variables de entorno en hPanel:** en el paso *Review build settings* (o luego en el menú **Environment variables**), agrega estas variables (no subas un archivo `.env`):

   | Variable | Valor |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `TRUST_PROXY` | `true` |
   | `CORS_ORIGIN` | `https://tudominio.com,https://www.tudominio.com` |
   | `JWT_SECRET` | Secreto aleatorio de **mínimo 32 caracteres** |
   | `DB_HOST` | **`127.0.0.1`** *(recomendado sobre `localhost` para evitar errores IPv6 `::1` con `mysql2`)* |
   | `DB_PORT` | `3306` |
   | `DB_USER` | `u123456789_gastos_user` (tu usuario real) |
   | `DB_PASSWORD` | Tu contraseña de MySQL |
   | `DB_NAME` | `u123456789_control_gastos` (tu BD real) |

   > No fijes `PORT` manualmente si hPanel lo inyecta automáticamente; [`env.js`](backend/src/infrastructure/config/env.js) ya toma `process.env.PORT || 3000`.
   > Si modificas variables de entorno después del primer despliegue, **reinicia** la aplicación Node.js desde hPanel para que tome los cambios.

5. **Despliega** la aplicación y verifica que el **SSL (HTTPS)** esté activo en `api.tudominio.com`.
6. Abre `https://api.tudominio.com/` en el navegador; deberías ver:
   ```json
   { "mensaje": "API de Control de Gastos funcionando" }
   ```
   Si no arranca, revisa los **Runtime Logs** de la app en hPanel.

### Paso 4. Configurar y compilar el Frontend apuntando al subdominio

En tu computadora local, edita [`src/environments/environment.ts`](src/environments/environment.ts):

```ts
export const environment = {
  production: true,
  apiUrl: 'https://api.tudominio.com/api'
};
```

Compila en modo producción:

```bash
npm ci
npm run build
```

### Paso 5. Subir el Frontend a `public_html/`

1. En **hPanel → Administrador de archivos**, abre la carpeta `public_html/` de `tudominio.com`.
2. Elimina cualquier archivo por defecto (como `default.php`).
3. Sube **todo el contenido interno** de `dist/control-gastos-v1/browser/` directamente dentro de `public_html/` (de forma que `public_html/index.html` exista en la raíz, **no** `public_html/browser/index.html`).

### Paso 6. Subir el archivo `.htaccess` para rutas de Angular

Sube el archivo listo [`deploy/hostinger-hpanel/.htaccess`](deploy/hostinger-hpanel/.htaccess) dentro de `public_html/` (recuerda activar *mostrar archivos ocultos* en el Administrador de archivos si no lo ves):

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On

  # Forzar HTTPS
  RewriteCond %{HTTPS} !=on
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # Permitir acceso directo a archivos y carpetas reales
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  # Redirigir el resto de rutas al SPA de Angular
  RewriteRule ^ index.html [L]
</IfModule>

# No cachear index.html
<Files "index.html">
  <IfModule mod_headers.c>
    Header set Cache-Control "no-store, no-cache, must-revalidate"
  </IfModule>
</Files>
```

### Paso 7. Activar SSL en el dominio principal

En **hPanel → Seguridad → SSL**, confirma que el certificado SSL esté activo para `tudominio.com` (y `www.tudominio.com`).

### Flujo por consola SSH (clonando con `git clone`)

Si prefieres trabajar desde la consola SSH de tu cuenta de hosting Cloud (hPanel → **Avanzado → Acceso SSH**):

> **Regla importante:** **NO** clones el repositorio dentro de `public_html/`, porque expondrías `.git/`, `backend/`, el código fuente y posibles secretos. Clónalo siempre en tu carpeta home (por ejemplo `~/control-gastos-v1`).

1. **Clona el proyecto fuera de `public_html`:**
   ```bash
   cd ~
   git clone https://github.com/TU_USUARIO/control-gastos-v1.git control-gastos-v1
   cd ~/control-gastos-v1
   ls ~/domains
   ```
   *(Con `ls ~/domains` confirmas el nombre exacto de la carpeta de tu dominio, normalmente `~/domains/tudominio.com/public_html`.)*

2. **Importa la base de datos por SSH** (primero créala en hPanel → **Bases de datos**):
   ```bash
   mysql -h 127.0.0.1 -u u123456789_gastos_user -p u123456789_control_gastos < ~/control-gastos-v1/deploy/hostinger-hpanel/db-hpanel.sql
   ```

3. **Verifica la versión de Node.js en SSH y compila el Frontend:**
   - Primero edita `src/environments/environment.ts` con `apiUrl: 'https://api.tudominio.com/api'` (o haz el cambio en tu repo antes de clonar):
     ```bash
     nano ~/control-gastos-v1/src/environments/environment.ts
     ```
   - Verifica `node -v` (Angular 19 necesita Node `>= 18.19`, ideal `20` o `22` LTS). Luego instala y compila:
     ```bash
     cd ~/control-gastos-v1
     node -v
     npm ci
     npm run build
     ```
     *(Si el build falla por memoria en hosting compartido/Cloud, prueba `NODE_OPTIONS=--max-old-space-size=2048 npm run build`, o compílalo en tu PC local y sube solo `dist/control-gastos-v1/browser/`.)*

4. **Publica los archivos estáticos del Frontend en `public_html/`:**
   ```bash
   rm -f ~/domains/tudominio.com/public_html/default.php
   cp -r ~/control-gastos-v1/dist/control-gastos-v1/browser/* ~/domains/tudominio.com/public_html/
   cp ~/control-gastos-v1/deploy/hostinger-hpanel/.htaccess ~/domains/tudominio.com/public_html/.htaccess
   ```

5. **Backend Node.js (importante):**
   - **No** dejes el backend corriendo solo con `node src/server.js` desde SSH, porque el proceso se detendrá al cerrar la consola y no quedará enlazado al proxy HTTPS de `api.tudominio.com`.
   - Para que el backend quede activo 24/7 con HTTPS en `api.tudominio.com`, regístralo en **hPanel → Sitios web → Web App / Node.js** conectando tu mismo repositorio de GitHub/GitLab (directorio raíz `backend`) o subiendo un `.zip` del contenido de `backend/` (que puedes generar desde SSH mismo si aún no quieres conectar GitHub):
     ```bash
     cd ~/control-gastos-v1/backend
     zip -r ~/backend-hpanel.zip . -x "node_modules/*" ".env" "cookies.txt"
     ```
     *(Así se excluyen `node_modules/`, `.env` y `cookies.txt`, y se conserva `.env.example` para que hPanel detecte las variables.)*
   - Luego descarga `~/backend-hpanel.zip` o conecta el repo en hPanel y configura las variables de entorno del **Paso 3** (`NODE_ENV=production`, `TRUST_PROXY=true`, `CORS_ORIGIN`, `JWT_SECRET`, `DB_HOST=127.0.0.1`, etc.).

6. **Actualizar más adelante desde SSH:**
   ```bash
   cd ~/control-gastos-v1
   git pull origin main
   npm ci
   npm run build
   rm -rf ~/domains/tudominio.com/public_html/*
   cp -r ~/control-gastos-v1/dist/control-gastos-v1/browser/* ~/domains/tudominio.com/public_html/
   cp ~/control-gastos-v1/deploy/hostinger-hpanel/.htaccess ~/domains/tudominio.com/public_html/.htaccess
   ```
   *(Recuerda que `rm -rf .../*` no borra archivos ocultos, pero volver a copiar `.htaccess` asegura que quede actualizado.)*
   Y si cambió el backend, redespliégalo/reinícialo en hPanel.

### Caso específico: publicar en subcarpeta (ej. `https://proyectos-mx.com/control-gastos/`)

Como ya tienes otra app funcionando en `https://proyectos-mx.com/appbarberweb/`, para publicar Control de Gastos en una subcarpeta (por ejemplo `https://proyectos-mx.com/control-gastos/`) **sin afectar `appbarberweb`**, aplica estos 4 ajustes:

1. **Subdominio propio para el backend** (recomendado): usa `https://api-gastos.proyectos-mx.com` (o el subdominio que prefieras) para que la cookie `token` del backend **no colisione** con otras apps alojadas en `proyectos-mx.com`.
2. **`CORS_ORIGIN` SIN la subcarpeta:** el navegador nunca envía la ruta en el header `Origin`. Configura exactamente:
   ```env
   CORS_ORIGIN=https://proyectos-mx.com,https://www.proyectos-mx.com
   ```
   *(Si pones `https://proyectos-mx.com/control-gastos`, el backend devolverá `403 Origen no permitido`.)*
3. **Compilar Angular con `--base-href`:** [`src/environments/environment.ts`](src/environments/environment.ts) ya está configurado con `apiUrl: 'https://api-gastos.proyectos-mx.com/api'`, y [`package.json`](package.json) incluye el script `build:hostinger` con `--base-href /control-gastos/`:
   ```bash
   cd ~/control-gastos-v1
   npm ci
   npm run build:hostinger
   ```
4. **Publicar solo en su subcarpeta** (sin tocar `public_html/appbarberweb/`):
   ```bash
   mkdir -p ~/domains/proyectos-mx.com/public_html/control-gastos
   rm -rf ~/domains/proyectos-mx.com/public_html/control-gastos/*
   cp -r ~/control-gastos-v1/dist/control-gastos-v1/browser/* ~/domains/proyectos-mx.com/public_html/control-gastos/
   cp ~/control-gastos-v1/deploy/hostinger-hpanel/.htaccess ~/domains/proyectos-mx.com/public_html/control-gastos/.htaccess
   ```
   El archivo [`deploy/hostinger-hpanel/.htaccess`](deploy/hostinger-hpanel/.htaccess) ya incluye `RewriteBase /control-gastos/`. Si eliges otro nombre de carpeta (por ejemplo `/controlgastos/`), cámbialo en **ambos** lugares: `--base-href` y `RewriteBase`.

> **Actualizaciones futuras en subcarpeta:** nunca ejecutes `rm -rf ~/domains/proyectos-mx.com/public_html/*` porque borrarías `appbarberweb`; limpia únicamente `~/domains/proyectos-mx.com/public_html/control-gastos/*`.

---

## 5. Checklist de verificación post-despliegue

- [ ] `https://tudominio.com` carga la aplicación sin errores en la consola del navegador.
- [ ] `https://tudominio.com/api/auth/me` (Opción A) o `https://api.tudominio.com/api/auth/me` (Opción B) responde **401** sin sesión iniciada (confirma que el proxy/subdominio llega al backend).
- [ ] Puedes **registrar** una cuenta nueva e **iniciar sesión**.
- [ ] En **DevTools → Application → Cookies**, existe la cookie `token` con los atributos **`HttpOnly`**, **`Secure`** y **`SameSite=Lax`**.
- [ ] Al recargar directamente `https://tudominio.com/dashboard` o `/login` **no** aparece error 404.
- [ ] Puedes crear, editar, buscar y eliminar un gasto y persiste tras recargar la página.
- [ ] En `pm2 logs control-gastos-api` (o en los logs de hPanel) no hay errores de MySQL ni de `express-rate-limit`.

---

## 6. Cómo actualizar la aplicación (re-despliegues futuros)

### En VPS (Opción A)

**Actualizar Backend:**

```bash
cd /var/www/control-gastos-src
git pull origin main
cd backend
npm ci --omit=dev
pm2 restart control-gastos-api
pm2 logs control-gastos-api --lines 20
```

**Actualizar Frontend (compilando en local):**

```bash
npm run build
scp -r dist/control-gastos-v1/browser/* root@IP_DE_TU_VPS:/var/www/control-gastos/
```

Y si se agregaron nuevas tablas o índices a `backend/src/db.sql`, aplica únicamente los cambios SQL nuevos en MySQL (no borres las tablas existentes).

### En Web / Cloud Hosting (Opción B)

- **Backend:** haz `git push` a la rama conectada en hPanel (o vuelve a subir el ZIP y pulsa *Redesplegar*).
- **Frontend:** vuelve a ejecutar `npm run build` (manteniendo el `apiUrl` de producción) y reemplaza los archivos en `public_html/` (conservando `.htaccess`).

---

## 7. Solución de problemas frecuentes

| Problema | Causa probable | Solución |
| --- | --- | --- |
| El backend no arranca: `JWT_SECRET debe tener al menos 32 caracteres en producción` | `JWT_SECRET` corto o ausente con `NODE_ENV=production` | Genera uno de 48 bytes con `crypto.randomBytes(48).toString('hex')` y actualiza `.env` / variables de hPanel. |
| Error `403 Origen no permitido` al hacer login/registro o crear gastos | `CORS_ORIGIN` no coincide exactamente con la URL del navegador | Incluye `https://tudominio.com,https://www.tudominio.com` **sin `/` al final**. |
| El login responde `200`, pero al entrar a `/dashboard` regresa a `/login` | Falta HTTPS (`cookie.secure` es `true`) o los dominios no comparten sitio (`sameSite: 'lax'`) | Verifica HTTPS activo y que front y back compartan dominio (`tudominio.com` + `/api` o `api.tudominio.com`). |
| Error `404` al recargar `/dashboard` o `/login` | Falta configuración de fallback SPA | Revisa `try_files $uri $uri/ /index.html;` en Nginx o el archivo `public_html/.htaccess` en hPanel. |
| Error/advertencia de `express-rate-limit` sobre `X-Forwarded-For` | `TRUST_PROXY` está en `false` detrás de proxy | Configura `TRUST_PROXY=true` y reinicia el backend. |
| Error al conectar a MySQL (`Access denied` o `ECONNREFUSED`) | Credenciales, host o nombre de BD incorrectos, o `localhost` resolviendo a IPv6 `::1` | Usa **`DB_HOST=127.0.0.1`** (no `localhost`), verifica usuario/BD **con prefijo** (`u123456789_...`) y reinicia la app Node.js en hPanel tras cambiar variables. |
| Error `CREATE DATABASE` / `Access denied` al importar `db.sql` en phpMyAdmin | Hosting compartido restringe crear BD por SQL | Crea la BD en hPanel, selecciónala y ejecuta solo los `CREATE TABLE` del Paso 2 de la Opción B. |
| `ng build` se congela o falla con `Killed` en VPS | Poca RAM en el VPS | Compila localmente en tu computadora y sube `dist/control-gastos-v1/browser/` por `scp` o SFTP. |
