# Control de Gastos (`control-gastos-v1`)

Aplicación web y móvil responsiva para el control personal de gastos, desarrollada con **Angular 19**, **Node.js + Express 5 (Arquitectura Hexagonal)** y **MySQL**.

> Para el detalle completo de arquitectura, seguridad, base de datos y referencia de API, consulta [DOCUMENTACION.md](DOCUMENTACION.md) o el documento Word [DOCUMENTACION_CONTROL_GASTOS.docx](DOCUMENTACION_CONTROL_GASTOS.docx).

---

## Características principales

- **Autenticación segura:** Registro, inicio y cierre de sesión con JWT (`HS256`) en cookie `httpOnly`, contraseñas con `bcryptjs` (12 rondas), rate limiting, cabeceras de seguridad HTTP y validación de origen (`CORS` / `Origin`).
- **Interfaz responsiva móvil y web:** Menú hamburguesa con drawer lateral en móvil (`<= 768px`), navegación horizontal en escritorio y vistas separadas (**Resumen**, **Registrar gasto**, **Mis gastos**) para evitar scroll innecesario.
- **Listado optimizado para grandes volúmenes:** Tarjetas en móvil y tabla en escritorio, búsqueda con *debounce* (`300 ms`), confirmación de eliminación en línea y **paginación real en MySQL** con totales globales calculados en SQL (`COUNT` y `SUM`).
- **Backend en Arquitectura Hexagonal:** Separación en `domain/` (entidades, errores y puertos), `application/` (casos de uso) e `infrastructure/` (adaptadores Express, MySQL, Bcrypt y JWT).

---

## Estructura rápida

```text
control-gastos-v1/
├── src/                  # Frontend Angular 19 (standalone components, guards, interceptor)
├── backend/
│   ├── src/
│   │   ├── domain/       # Entidades, errores y puertos
│   │   ├── application/  # Casos de uso (auth y gastos)
│   │   ├── infrastructure/ # Express, MySQL, Bcrypt, JWT y config
│   │   ├── container.js  # Inyección de dependencias
│   │   ├── server.js     # Arranque del servidor
│   │   └── db.sql        # Esquema MySQL
│   ├── tests/            # Pruebas unitarias en memoria (node --test)
│   └── .env.example      # Plantilla de variables de entorno
├── DOCUMENTACION.md
└── DOCUMENTACION_CONTROL_GASTOS.docx
```

---

## Puesta en marcha

### 1. Base de datos
Ejecuta [backend/src/db.sql](backend/src/db.sql) en tu instancia de MySQL.

### 2. Backend
Copia `backend/.env.example` a `backend/.env`, configura tus credenciales y `JWT_SECRET` (mínimo 32 caracteres en producción), e inicia el servidor:

```bash
cd backend
npm install
npm run dev
```

*(Opcional)* Crear usuario de prueba (`prueba@controlgastos.com` / `Prueba12345`):
```bash
node crear-usuario.js
```

### 3. Frontend
En la raíz del proyecto:

```bash
npm install
npm start
```

Disponible en `http://localhost:4200/` (API en `http://localhost:3000/`).

---

## Scripts disponibles

- **Backend (`backend/`):**
  - `npm run dev` — Inicia el servidor con `nodemon` (recarga automática).
  - `npm start` — Inicia el servidor con `node src/server.js`.
  - `npm test` — Ejecuta las pruebas unitarias de casos de uso con `node --test`.
- **Frontend (raíz):**
  - `npm start` — Inicia el servidor de desarrollo Angular (`ng serve`).
  - `npm run build` — Genera el build de producción en `dist/control-gastos-v1`.
