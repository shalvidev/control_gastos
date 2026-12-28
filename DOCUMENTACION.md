# Documentación del Proyecto — Control de Gastos (`control-gastos-v1`)

Aplicación web y móvil responsiva para la gestión personal de gastos con autenticación por usuario, construida con **Angular 19** en el frontend, **Node.js + Express 5** bajo **Arquitectura Hexagonal (Ports & Adapters)** en el backend, y **MySQL** como base de datos.

---

## 1. Visión General y Stack Tecnológico

| Capa | Tecnología | Propósito |
| --- | --- | --- |
| **Frontend** | Angular 19 (componentes *standalone*, `FormsModule`, `HttpClient`, `RxJS`) | Interfaz responsiva (login, registro, menú hamburguesa, resumen, formulario y listado paginado) |
| **Backend** | Node.js + Express 5 (`express` ^5.3.0) | API REST desacoplada mediante Arquitectura Hexagonal |
| **Base de datos** | MySQL (`mysql2/promise`) | Persistencia relacional de `usuarios` y `gastos` con índice compuesto para paginación |
| **Seguridad** | `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`, `cors` | Sesiones JWT en cookies `httpOnly`, hash de contraseñas, cabeceras HTTP y rate limiting |

---

## 2. Estructura del Proyecto

```text
control-gastos-v1/
├── angular.json
├── package.json
├── README.md
├── DOCUMENTACION.md
├── DOCUMENTACION_CONTROL_GASTOS.docx
├── src/                                      # Frontend Angular
│   ├── index.html                            # HTML en español y viewport móvil
│   ├── styles.css                            # Estilos base globales
│   ├── environments/
│   │   ├── environment.ts                    # Configuración de producción (apiUrl: '/api')
│   │   └── environment.development.ts        # Configuración local (apiUrl: 'http://localhost:3000/api')
│   └── app/
│       ├── app.config.ts                     # Router + HttpClient con authInterceptor
│       ├── app.routes.ts                     # Rutas lazy-loaded (/login, /registro, /dashboard)
│       ├── guards/auth.guard.ts              # Protege /dashboard consultando /api/auth/me
│       ├── interceptors/auth.interceptor.ts  # Envía credenciales y redirige a /login ante 401
│       ├── models/                           # Gasto, PaginacionGastos, ResumenGastos, Usuario
│       ├── services/                         # AuthService y GastoService
│       └── components/
│           ├── login/                        # Inicio de sesión
│           ├── registro/                     # Registro de cuenta
│           ├── navbar/                       # Barra superior (desktop) y menú hamburguesa + drawer (móvil)
│           ├── dashboard/                    # Vistas separadas: Resumen, Registrar gasto y Mis gastos
│           ├── gasto-form/                   # Formulario de creación/edición con validación en línea
│           └── gasto-list/                   # Tabla (desktop), tarjetas (móvil), buscador y paginación
└── backend/                                  # Backend Node.js (Arquitectura Hexagonal)
    ├── .env.example                          # Plantilla de variables de entorno
    ├── crear-usuario.js                      # Script para crear usuario de prueba
    ├── package.json
    ├── tests/hexagonal.test.js               # Pruebas unitarias de casos de uso en memoria
    └── src/
        ├── db.sql                            # Script SQL de creación de BD, tablas e índices
        ├── container.js                      # Composition Root (inyección de dependencias)
        ├── server.js                         # Punto de entrada y arranque HTTP
        ├── domain/                           # Núcleo del negocio (sin dependencias externas)
        ├── application/                      # Casos de uso
        └── infrastructure/                   # Adaptadores HTTP, MySQL, Bcrypt, JWT y config
```

---

## 3. Experiencia Móvil, Navegación y Paginación

### Navegación responsiva (`NavbarComponent` + `DashboardComponent`)
Para evitar que todas las secciones aparezcan apiladas en la misma pantalla y reducir el scroll en dispositivos móviles:
- **Menú hamburguesa + drawer lateral (móvil `<= 768px`):** Botón en la barra superior fija que despliega el menú lateral con los datos del usuario y acceso directo a **Resumen**, **Registrar gasto**, **Mis gastos** (con contador total) y **Cerrar sesión**. Se cierra al seleccionar una vista, tocar el fondo o presionar `Escape`.
- **Navegación horizontal (escritorio `> 768px`):** Pestañas integradas en la barra superior.
- **Vistas independientes en [dashboard.component.ts](src/app/components/dashboard/dashboard.component.ts):**
  - **Resumen:** Tarjetas globales de *Total de gastos* y *Registros*, accesos rápidos (`+ Registrar gasto`, `Ver mis gastos`) y los últimos 4 movimientos recientes.
  - **Registrar gasto:** Formulario enfocado; al editar desde el listado cambia automáticamente a esta vista y al guardar o cancelar regresa a *Mis gastos* con notificación de estado.
  - **Mis gastos:** Listado exclusivo adaptado a tarjetas en móvil (`<= 640px`) y tabla en escritorio, con confirmación en línea para eliminar.

### Paginación y búsqueda escalable (1,000+ registros)
- **Backend + SQL:** `GET /api/gastos?page=1&limit=15&q=...` pagina en MySQL usando `LIMIT` / `OFFSET` (límite por defecto `15`, máximo `100`) con el índice compuesto `idx_gastos_usuario_fecha (usuario_id, fecha_registro, id)`.
- **Totales globales exactos:** `MySqlGastoRepository.findPaginatedByUsuarioId` ejecuta `COUNT(*)` y `COALESCE(SUM(precio), 0)` sobre todos los gastos del usuario para que el **Resumen** y el contador del menú siempre reflejen el total real sin importar la página o búsqueda activa.
- **Frontend:** [gasto-list.component.ts](src/app/components/gasto-list/gasto-list.component.ts) incluye buscador con *debounce* de `300 ms`, indicador de carga y controles de paginación (*Anterior*, *página / total*, *Siguiente* y rango mostrado).

---

## 4. Arquitectura Hexagonal del Backend

El backend sigue el patrón **Arquitectura Hexagonal (Ports & Adapters)** manteniendo las rutas, contratos JSON, códigos de estado y reglas de seguridad.

### Diagrama de dependencias

```mermaid
flowchart LR
    HTTP["Adaptadores Primarios<br/>(Express Routes & Controllers)"] --> UC["Aplicación<br/>(Casos de Uso)"]
    UC --> DOM["Dominio<br/>(Entidades, Errores y Puertos)"]
    MYSQL["Adaptadores Secundarios<br/>(MySQL Repositories)"] -.->|implementan| DOM
    SEC["Adaptadores Secundarios<br/>(Bcrypt & JWT)"] -.->|implementan| DOM
```

La regla principal es que **el dominio y los casos de uso no importan `express`, `mysql2`, `bcryptjs` ni `jsonwebtoken`**. Toda dependencia externa se conecta mediante puertos en [container.js](backend/src/container.js).

### Capas implementadas

#### A. Dominio (`backend/src/domain/`)
Contiene las reglas de negocio puras, errores tipados y contratos (puertos):
- **Errores de dominio** ([domain.error.js](backend/src/domain/errors/domain.error.js)):
  - `ValidationError` (`VALIDATION_ERROR`)
  - `UnauthorizedError` (`UNAUTHORIZED`)
  - `NotFoundError` (`NOT_FOUND`)
  - `ConflictError` (`CONFLICT`)
- **Entidades y validaciones:**
  - [usuario.entity.js](backend/src/domain/entities/usuario.entity.js): `validarRegistro` (nombre obligatorio máx. 100 caracteres, email válido máx. 190 caracteres, contraseña de 8 caracteres a 72 bytes UTF-8) y `validarCredenciales`.
  - [gasto.entity.js](backend/src/domain/entities/gasto.entity.js): `validarIdGasto` (entero positivo), `validarDatosGasto` (producto obligatorio máx. 150 caracteres, precio numérico finito `> 0` y `<= 9999999999.99` redondeado a 2 decimales, descripción opcional máx. 1000 caracteres) y `validarParametrosPaginacion` (`page >= 1`, `limit` de `1` a `100`, `q` máx. 150 caracteres).
- **Puertos de salida (`domain/ports/`):**
  - `UsuarioRepositoryPort`: `findByEmail`, `findPublicById`, `existsByEmail`, `create`.
  - `GastoRepositoryPort`: `findAllByUsuarioId`, `findPaginatedByUsuarioId`, `create`, `updateByIdAndUsuarioId`, `deleteByIdAndUsuarioId`.
  - `PasswordHasherPort`: `hash`, `compare`, `compareDummy`.
  - `TokenServicePort`: `sign`, `verify`.

#### B. Aplicación (`backend/src/application/use-cases/`)
Orquesta cada operación del sistema recibiendo los puertos por inyección de dependencias:
- **Autenticación (`auth/`):**
  - `RegistrarUsuarioUseCase`: valida datos, verifica unicidad del correo, cifra contraseña, crea usuario y genera token.
  - `IniciarSesionUseCase`: valida credenciales, compara hash (o ejecuta `compareDummy` si el usuario no existe) y genera token.
  - `VerificarSesionUseCase`: valida formato y firma del token y confirma que el usuario siga existiendo en el repositorio.
- **Gastos (`gastos/`):**
  - `ListarGastosUseCase`: valida paginación/búsqueda y devuelve `{ items, pagination, resumen }`.
  - `CrearGastoUseCase`
  - `ActualizarGastoUseCase`
  - `EliminarGastoUseCase`

#### C. Infraestructura (`backend/src/infrastructure/`)
Implementa los detalles técnicos y adapta el mundo exterior al dominio:
- **Configuración y BD:**
  - [env.js](backend/src/infrastructure/config/env.js): carga `backend/.env` de forma independiente al directorio de ejecución, valida `JWT_SECRET` (advierte si es `< 32` caracteres en desarrollo y detiene el arranque en producción) y parsea `CORS_ORIGIN`, `PORT`, `TRUST_PROXY` y credenciales de MySQL.
  - [mysql.pool.js](backend/src/infrastructure/database/mysql.pool.js): crea el pool de conexiones `mysql2/promise`.
- **Adaptadores de persistencia (`adapters/persistence/`):**
  - `MySqlUsuarioRepository`: implementa `UsuarioRepositoryPort` con consultas parametrizadas y traduce `ER_DUP_ENTRY` a `ConflictError`.
  - `MySqlGastoRepository`: implementa `GastoRepositoryPort` filtrando siempre por `usuario_id`, seleccionando columnas explícitas, escapando caracteres especiales en `LIKE` (`ESCAPE '!'`) y calculando totales globales en SQL.
- **Adaptadores de seguridad (`adapters/security/`):**
  - `BcryptPasswordHasher`: `bcryptjs` con 12 rondas y hash ficticio precalculado para mitigar enumeración por tiempo.
  - `JwtTokenService`: firma y verifica tokens `HS256` con expiración de `8h`.
- **Adaptadores HTTP (`http/`):**
  - [app.js](backend/src/infrastructure/http/app.js): configura Express, CORS, middlewares de seguridad, rutas y manejo centralizado de errores.
  - Controladores ([auth.controller.js](backend/src/infrastructure/http/controllers/auth.controller.js), [gastos.controller.js](backend/src/infrastructure/http/controllers/gastos.controller.js)): traducen peticiones HTTP a llamadas de casos de uso y gestionan la cookie `token`.
  - Middlewares: [auth.middleware.js](backend/src/infrastructure/http/middlewares/auth.middleware.js), [security.middleware.js](backend/src/infrastructure/http/middlewares/security.middleware.js) y [error-handler.middleware.js](backend/src/infrastructure/http/middlewares/error-handler.middleware.js) (mapea `DomainError` a `400`, `401`, `404` o `409` sin filtrar trazas internas).

#### D. Ensamblado (`container.js` y `server.js`)
- [container.js](backend/src/container.js): instancia repositorios, servicios de seguridad, casos de uso, controladores y routers en `crearAplicacionHexagonal({ config, pool })`.
- [server.js](backend/src/server.js): carga configuración, verifica conectividad con MySQL (`SELECT 1`) y levanta el servidor HTTP.

---

## 5. Seguridad Implementada

1. **Autenticación y sesiones:**
   - JWT firmado explícitamente con `HS256` (expiración `8h`) y payload mínimo (`{ id }`).
   - Token almacenado en cookie `httpOnly`, `sameSite: 'lax'`, `path: '/'` y `secure: true` en producción.
   - Verificación activa del usuario en BD en cada petición protegida.
   - Límite de 72 bytes en contraseña (tanto en registro como en login) para evitar truncamiento de `bcrypt`, y comparación con hash ficticio ante correos inexistentes.
2. **Protección HTTP y red:**
   - `x-powered-by` deshabilitado.
   - Cabeceras `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Cache-Control: no-store` en `/api` y `Strict-Transport-Security` en producción.
   - CORS restringido a `CORS_ORIGIN` con `credentials: true` y validación adicional de `Origin` en métodos `POST`, `PUT`, `PATCH` y `DELETE`.
   - Límite de payload JSON (`16kb`).
   - Rate limiting: `120` req / 15 min global en `/api` y `10` req / 15 min en `/api/auth/register` y `/api/auth/login`.
3. **Datos e integridad:**
   - Consultas SQL parametrizadas (`pool.execute`) y validación estricta de enteros en `LIMIT` / `OFFSET`.
   - Control de propiedad en todo el CRUD de gastos (`WHERE id = ? AND usuario_id = ?`).
   - Exclusión de `.env`, `.env.*`, `backend/cookies.txt` y `backend/node_modules/` en [.gitignore](.gitignore).
4. **Frontend:**
   - `authInterceptor` agrega `withCredentials: true` y redirige a `/login` limpiando estado local ante respuestas `401`.
   - Validación en línea y control de errores en el dashboard sin pérdida de datos del formulario si falla una petición.

---

## 6. Base de Datos (`backend/src/db.sql`)

Base de datos `control_gastos` (`utf8mb4_unicode_ci`) con dos tablas:

- **`usuarios`**: `id` (PK), `nombre` (`VARCHAR(100)`), `email` (`VARCHAR(190) UNIQUE`), `password_hash` (`VARCHAR(255)`), `fecha_registro` (`DATETIME`).
- **`gastos`**: `id` (PK), `usuario_id` (FK a `usuarios.id` con `ON DELETE CASCADE`), `producto` (`VARCHAR(150)`), `precio` (`DECIMAL(12,2)`), `descripcion` (`TEXT`), `fecha_registro` (`DATETIME`), `fecha_actualizacion` (`DATETIME`), más los índices `idx_gastos_usuario` e `idx_gastos_usuario_fecha (usuario_id, fecha_registro, id)`.

*(Si la base de datos ya existía previamente, puedes añadir el índice de paginado con `ALTER TABLE gastos ADD INDEX idx_gastos_usuario_fecha (usuario_id, fecha_registro, id);`).*

---

## 7. Referencia de Endpoints de la API

Base URL en desarrollo: `http://localhost:3000`

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| `GET` | `/` | No | Verificación básica de estado de la API |
| `POST` | `/api/auth/register` | No | Registra usuario, emite cookie `token` (`201`) |
| `POST` | `/api/auth/login` | No | Inicia sesión, emite cookie `token` (`200`) |
| `POST` | `/api/auth/logout` | No | Limpia la cookie `token` (`200`) |
| `GET` | `/api/auth/me` | Cookie JWT | Devuelve el usuario autenticado (`200`) |
| `GET` | `/api/gastos?page=1&limit=15&q=` | Cookie JWT | Lista gastos paginados/filtrados y devuelve `{ items, pagination, resumen }` (`200`) |
| `POST` | `/api/gastos` | Cookie JWT | Crea un gasto para el usuario autenticado (`201`) |
| `PUT` | `/api/gastos/:id` | Cookie JWT | Actualiza un gasto propio (`200` / `404`) |
| `DELETE` | `/api/gastos/:id` | Cookie JWT | Elimina un gasto propio (`200` / `404`) |

---

## 8. Guía de Instalación, Ejecución y Pruebas

### Requisitos previos
- Node.js (v20+) y npm
- MySQL Server en ejecución

### 1. Configurar la base de datos
Ejecutar el script [backend/src/db.sql](backend/src/db.sql) en MySQL.

### 2. Configurar variables de entorno del backend
Copiar `backend/.env.example` a `backend/.env` y completar credenciales:
```env
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:4200
TRUST_PROXY=false
JWT_SECRET=genera_una_clave_aleatoria_de_al_menos_32_caracteres
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=control_gastos
```

### 3. Instalar dependencias y arrancar el backend
```bash
cd backend
npm install
npm run dev
```
*(Opcional)* Para crear el usuario de prueba (`prueba@controlgastos.com` / `Prueba12345`) y asignarle gastos huérfanos:
```bash
node crear-usuario.js
```

### 4. Instalar dependencias y arrancar el frontend
En la raíz del proyecto:
```bash
npm install
npm start
```
Abrir `http://localhost:4200/` en el navegador.

### 5. Pruebas y compilación
- **Pruebas unitarias de casos de uso del backend (en memoria, sin requerir MySQL):**
  ```bash
  cd backend
  npm test
  ```
- **Compilación de producción del frontend:**
  ```bash
  npm run build
  ```
