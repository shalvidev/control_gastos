const test = require('node:test');
const assert = require('node:assert/strict');

const RegistrarUsuarioUseCase = require('../src/application/use-cases/auth/registrar-usuario.use-case');
const IniciarSesionUseCase = require('../src/application/use-cases/auth/iniciar-sesion.use-case');
const VerificarSesionUseCase = require('../src/application/use-cases/auth/verificar-sesion.use-case');
const ActualizarPerfilUseCase = require('../src/application/use-cases/auth/actualizar-perfil.use-case');
const CambiarPasswordUseCase = require('../src/application/use-cases/auth/cambiar-password.use-case');
const SolicitarRecuperacionPasswordUseCase = require('../src/application/use-cases/auth/solicitar-recuperacion-password.use-case');
const RestablecerPasswordUseCase = require('../src/application/use-cases/auth/restablecer-password.use-case');
const ListarGastosUseCase = require('../src/application/use-cases/gastos/listar-gastos.use-case');
const CrearGastoUseCase = require('../src/application/use-cases/gastos/crear-gasto.use-case');
const ActualizarGastoUseCase = require('../src/application/use-cases/gastos/actualizar-gasto.use-case');
const EliminarGastoUseCase = require('../src/application/use-cases/gastos/eliminar-gasto.use-case');
const ObtenerReporteGastosUseCase = require('../src/application/use-cases/gastos/obtener-reporte-gastos.use-case');
const GenerarReportePdfUseCase = require('../src/application/use-cases/gastos/generar-reporte-pdf.use-case');

const BcryptPasswordHasher = require('../src/infrastructure/adapters/security/bcrypt-password-hasher');
const JwtTokenService = require('../src/infrastructure/adapters/security/jwt-token.service');
const PdfkitReportGenerator = require('../src/infrastructure/adapters/pdf/pdfkit-report-generator');
const { ValidationError, UnauthorizedError, NotFoundError, ConflictError } = require('../src/domain/errors/domain.error');

class InMemoryUsuarioRepository {
    constructor() {
        this.usuarios = [];
        this.nextId = 1;
    }

    async findByEmail(email) {
        return this.usuarios.find(u => u.email === email) || null;
    }

    async findById(id) {
        return this.usuarios.find(u => u.id === id) || null;
    }

    async findPublicById(id) {
        const user = this.usuarios.find(u => u.id === id);
        if (!user) return null;
        return {
            id: user.id,
            nombre: user.nombre,
            email: user.email,
            fecha_registro: user.fecha_registro
        };
    }

    async existsByEmail(email) {
        return this.usuarios.some(u => u.email === email);
    }

    async create({ nombre, email, passwordHash }) {
        const nuevo = {
            id: this.nextId++,
            nombre,
            email,
            password_hash: passwordHash,
            fecha_registro: new Date().toISOString()
        };
        this.usuarios.push(nuevo);
        return { id: nuevo.id, nombre: nuevo.nombre, email: nuevo.email };
    }

    async updateNombreById({ id, nombre }) {
        const user = this.usuarios.find(u => u.id === id);
        if (!user) return null;
        user.nombre = nombre;
        return this.findPublicById(id);
    }

    async updatePasswordById({ id, passwordHash }) {
        const user = this.usuarios.find(u => u.id === id);
        if (!user) return false;
        user.password_hash = passwordHash;
        return true;
    }
}

class InMemoryPasswordResetTokenRepository {
    constructor() {
        this.tokens = [];
        this.nextId = 1;
    }

    async invalidateActiveByUsuarioId(usuarioId) {
        this.tokens.forEach(t => {
            if (t.usuario_id === usuarioId && !t.usado_en) {
                t.usado_en = new Date();
            }
        });
    }

    async create({ usuarioId, tokenHash, expiraEn }) {
        const nuevo = {
            id: this.nextId++,
            usuario_id: usuarioId,
            token_hash: tokenHash,
            expira_en: expiraEn,
            usado_en: null
        };
        this.tokens.push(nuevo);
        return nuevo.id;
    }

    async findValidByTokenHash(tokenHash) {
        const ahora = Date.now();
        return this.tokens.find(
            t => t.token_hash === tokenHash && !t.usado_en && new Date(t.expira_en).getTime() > ahora
        ) || null;
    }

    async markAsUsedById(id) {
        const row = this.tokens.find(t => t.id === id);
        if (row) row.usado_en = new Date();
    }
}

class InMemoryGastoRepository {
    constructor() {
        this.gastos = [];
        this.nextId = 1;
    }

    async findAllByUsuarioId(usuarioId) {
        return this.gastos.filter(g => g.usuario_id === usuarioId);
    }

    async findByUsuarioIdAndDateRange({ usuarioId, fechaInicio, fechaFin }) {
        return this.gastos
            .filter(g => {
                if (g.usuario_id !== usuarioId) return false;
                const fecha = String(g.fecha_registro || '').slice(0, 10);
                return fecha >= fechaInicio && fecha <= fechaFin;
            })
            .slice()
            .sort((a, b) => String(a.fecha_registro).localeCompare(String(b.fecha_registro)) || a.id - b.id)
            .map(({ usuario_id, ...rest }) => rest);
    }

    async findPaginatedByUsuarioId({ usuarioId, limit, offset, q }) {
        const delUsuario = this.gastos
            .filter(g => g.usuario_id === usuarioId)
            .slice()
            .sort((a, b) => b.id - a.id);

        const totalRegistros = delUsuario.length;
        const totalMonto = delUsuario.reduce((sum, g) => sum + Number(g.precio), 0);

        const termino = (q || '').toLowerCase();
        const filtrados = termino
            ? delUsuario.filter(g =>
                g.producto.toLowerCase().includes(termino) ||
                (g.descripcion || '').toLowerCase().includes(termino)
            )
            : delUsuario;

        const items = filtrados.slice(offset, offset + limit).map(({ usuario_id, ...rest }) => rest);

        return {
            items,
            totalFiltrados: filtrados.length,
            totalRegistros,
            totalMonto
        };
    }

    async create({ usuarioId, producto, precio, descripcion }) {
        const nuevo = {
            id: this.nextId++,
            usuario_id: usuarioId,
            producto,
            precio,
            descripcion,
            fecha_registro: new Date().toISOString(),
            fecha_actualizacion: new Date().toISOString()
        };
        this.gastos.push(nuevo);
        const { usuario_id, ...publico } = nuevo;
        return publico;
    }

    async updateByIdAndUsuarioId({ id, usuarioId, producto, precio, descripcion }) {
        const gasto = this.gastos.find(g => g.id === id && g.usuario_id === usuarioId);
        if (!gasto) return null;
        gasto.producto = producto;
        gasto.precio = precio;
        gasto.descripcion = descripcion;
        gasto.fecha_actualizacion = new Date().toISOString();
        const { usuario_id, ...publico } = gasto;
        return publico;
    }

    async deleteByIdAndUsuarioId({ id, usuarioId }) {
        const idx = this.gastos.findIndex(g => g.id === id && g.usuario_id === usuarioId);
        if (idx === -1) return false;
        this.gastos.splice(idx, 1);
        return true;
    }
}

test('Flujo completo de autenticación en arquitectura hexagonal', async () => {
    const usuarioRepository = new InMemoryUsuarioRepository();
    const passwordHasher = new BcryptPasswordHasher();
    const tokenService = new JwtTokenService({ secret: 'secreto-de-prueba-muy-largo-para-hs256-32bytes' });

    const registrar = new RegistrarUsuarioUseCase({ usuarioRepository, passwordHasher, tokenService });
    const login = new IniciarSesionUseCase({ usuarioRepository, passwordHasher, tokenService });
    const verificar = new VerificarSesionUseCase({ usuarioRepository, tokenService });

    const reg = await registrar.execute({
        nombre: 'Ana Pérez',
        email: 'Ana@Example.com',
        password: 'Password123'
    });
    assert.equal(reg.usuario.email, 'ana@example.com');
    assert.ok(reg.token);

    await assert.rejects(
        () => registrar.execute({ nombre: 'Ana', email: 'ana@example.com', password: 'Password123' }),
        ConflictError
    );

    const log = await login.execute({ email: 'ana@example.com', password: 'Password123' });
    assert.equal(log.usuario.id, reg.usuario.id);

    const sesion = await verificar.execute(log.token);
    assert.equal(sesion.email, 'ana@example.com');

    await assert.rejects(
        () => login.execute({ email: 'ana@example.com', password: 'Incorrecta' }),
        UnauthorizedError
    );

    await assert.rejects(
        () => verificar.execute('token.invalido'),
        UnauthorizedError
    );
});

test('CRUD, paginado, búsqueda y validaciones de gastos por propietario', async () => {
    const gastoRepository = new InMemoryGastoRepository();
    const listar = new ListarGastosUseCase({ gastoRepository });
    const crear = new CrearGastoUseCase({ gastoRepository });
    const actualizar = new ActualizarGastoUseCase({ gastoRepository });
    const eliminar = new EliminarGastoUseCase({ gastoRepository });

    const creado = await crear.execute({
        usuarioId: 1,
        datos: { producto: '  Café  ', precio: '45.556', descripcion: '  Mañana  ' }
    });
    assert.equal(creado.producto, 'Café');
    assert.equal(creado.precio, 45.56);
    assert.equal(creado.descripcion, 'Mañana');

    await crear.execute({ usuarioId: 1, datos: { producto: 'Transporte', precio: 100 } });
    await crear.execute({ usuarioId: 1, datos: { producto: 'Despensa', precio: 250 } });

    const pagina1 = await listar.execute({ usuarioId: 1, page: 1, limit: 2 });
    assert.equal(pagina1.items.length, 2);
    assert.equal(pagina1.pagination.totalItems, 3);
    assert.equal(pagina1.pagination.totalPages, 2);
    assert.equal(pagina1.resumen.totalRegistros, 3);
    assert.equal(pagina1.resumen.totalMonto, 395.56);

    const pagina2 = await listar.execute({ usuarioId: 1, page: 2, limit: 2 });
    assert.equal(pagina2.items.length, 1);
    assert.equal(pagina2.items[0].producto, 'Café');

    const filtrado = await listar.execute({ usuarioId: 1, page: 1, limit: 15, q: 'café' });
    assert.equal(filtrado.items.length, 1);
    assert.equal(filtrado.pagination.totalItems, 1);
    assert.equal(filtrado.resumen.totalRegistros, 3);
    assert.equal(filtrado.resumen.totalMonto, 395.56);

    const listaUser2 = await listar.execute({ usuarioId: 2 });
    assert.equal(listaUser2.items.length, 0);

    await assert.rejects(
        () => listar.execute({ usuarioId: 1, page: 0 }),
        ValidationError
    );

    await assert.rejects(
        () => crear.execute({ usuarioId: 1, datos: { producto: 'Café', precio: -5 } }),
        ValidationError
    );

    await assert.rejects(
        () => actualizar.execute({ id: creado.id, usuarioId: 2, datos: { producto: 'Otro', precio: 10 } }),
        NotFoundError
    );

    const actualizado = await actualizar.execute({
        id: creado.id,
        usuarioId: 1,
        datos: { producto: 'Café americano', precio: 50, descripcion: '' }
    });
    assert.equal(actualizado.producto, 'Café americano');
    assert.equal(actualizado.descripcion, null);

    await assert.rejects(
        () => eliminar.execute({ id: creado.id, usuarioId: 2 }),
        NotFoundError
    );

    await eliminar.execute({ id: creado.id, usuarioId: 1 });
    assert.equal((await listar.execute({ usuarioId: 1 })).resumen.totalRegistros, 2);
});

test('Reporte de gastos por periodo y generación de PDF', async () => {
    const gastoRepository = new InMemoryGastoRepository();
    gastoRepository.gastos.push(
        {
            id: 1,
            usuario_id: 1,
            producto: 'Despensa',
            precio: 450.5,
            descripcion: 'Supermercado semanal',
            fecha_registro: '2026-12-03 10:00:00',
            fecha_actualizacion: '2026-12-03 10:00:00'
        },
        {
            id: 2,
            usuario_id: 1,
            producto: 'Café',
            precio: 65,
            descripcion: null,
            fecha_registro: '2026-12-10 08:30:00',
            fecha_actualizacion: '2026-12-10 08:30:00'
        },
        {
            id: 3,
            usuario_id: 1,
            producto: 'Renta',
            precio: 5000,
            descripcion: 'Pago mensual',
            fecha_registro: '2026-12-20 12:00:00',
            fecha_actualizacion: '2026-12-20 12:00:00'
        },
        {
            id: 4,
            usuario_id: 2,
            producto: 'Otro usuario',
            precio: 999,
            descripcion: 'No debe aparecer',
            fecha_registro: '2026-12-05 09:00:00',
            fecha_actualizacion: '2026-12-05 09:00:00'
        }
    );

    const obtenerReporte = new ObtenerReporteGastosUseCase({ gastoRepository });

    const quincenal1 = await obtenerReporte.execute({
        usuarioId: 1,
        tipo: 'quincenal',
        fechaInicio: '2026-12-01',
        fechaFin: '2026-12-15'
    });
    assert.equal(quincenal1.tipo, 'quincenal');
    assert.equal(quincenal1.tipoLabel, 'Quincenal');
    assert.equal(quincenal1.resumen.totalRegistros, 2);
    assert.equal(quincenal1.resumen.totalMonto, 515.5);
    assert.equal(quincenal1.resumen.promedioMonto, 257.75);
    assert.equal(quincenal1.items[0].producto, 'Despensa');

    const mensual = await obtenerReporte.execute({
        usuarioId: 1,
        tipo: 'mensual',
        fechaInicio: '2026-12-01',
        fechaFin: '2026-12-31'
    });
    assert.equal(mensual.resumen.totalRegistros, 3);
    assert.equal(mensual.resumen.totalMonto, 5515.5);

    const vacio = await obtenerReporte.execute({
        usuarioId: 1,
        tipo: 'semanal',
        fechaInicio: '2026-01-05',
        fechaFin: '2026-01-11'
    });
    assert.equal(vacio.resumen.totalRegistros, 0);
    assert.equal(vacio.resumen.totalMonto, 0);
    assert.equal(vacio.resumen.promedioMonto, 0);

    await assert.rejects(
        () => obtenerReporte.execute({
            usuarioId: 1,
            tipo: 'anual',
            fechaInicio: '2026-01-01',
            fechaFin: '2026-12-31'
        }),
        ValidationError
    );

    await assert.rejects(
        () => obtenerReporte.execute({
            usuarioId: 1,
            tipo: 'mensual',
            fechaInicio: '2026-02-31',
            fechaFin: '2026-03-01'
        }),
        ValidationError
    );

    await assert.rejects(
        () => obtenerReporte.execute({
            usuarioId: 1,
            tipo: 'semanal',
            fechaInicio: '2026-12-15',
            fechaFin: '2026-12-01'
        }),
        ValidationError
    );

    await assert.rejects(
        () => obtenerReporte.execute({
            usuarioId: 1,
            tipo: 'mensual',
            fechaInicio: '2025-01-01',
            fechaFin: '2026-02-01'
        }),
        ValidationError
    );

    const fakePdfGenerator = {
        async generarReporteGastosPdf({ usuario, reporte }) {
            return Buffer.from(`%PDF-1.4\n%${usuario.nombre}:${reporte.items.length}`);
        }
    };
    const generarPdf = new GenerarReportePdfUseCase({
        obtenerReporteGastosUseCase: obtenerReporte,
        reportGenerator: fakePdfGenerator
    });

    const pdf = await generarPdf.execute({
        usuario: { id: 1, nombre: 'Ana Pérez', email: 'ana@example.com' },
        tipo: 'quincenal',
        fechaInicio: '2026-12-01',
        fechaFin: '2026-12-15'
    });
    assert.equal(pdf.nombreArchivo, 'reporte-gastos-quincenal-2026-12-01-a-2026-12-15.pdf');
    assert.ok(pdf.buffer.subarray(0, 5).toString('ascii') === '%PDF-');
});

test('PdfkitReportGenerator genera PDF válido con datos, paginación y vacío', async () => {
    const generator = new PdfkitReportGenerator();
    const gastoRepository = new InMemoryGastoRepository();
    const obtenerReporte = new ObtenerReporteGastosUseCase({ gastoRepository });
    const generarPdf = new GenerarReportePdfUseCase({
        obtenerReporteGastosUseCase: obtenerReporte,
        reportGenerator: generator
    });

    // Caso vacío
    const pdfVacio = await generarPdf.execute({
        usuario: { id: 1, nombre: 'José Ñúñez', email: 'jose@example.com' },
        tipo: 'semanal',
        fechaInicio: '2026-12-28',
        fechaFin: '2027-01-03'
    });
    assert.ok(Buffer.isBuffer(pdfVacio.buffer));
    assert.equal(pdfVacio.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdfVacio.buffer.length > 1000);

    // Caso con 40 registros para forzar múltiples páginas
    for (let i = 1; i <= 40; i++) {
        const dia = String(((i - 1) % 28) + 1).padStart(2, '0');
        gastoRepository.gastos.push({
            id: i,
            usuario_id: 1,
            producto: `Gasto #${i} — Café y pan`,
            precio: 125.5 * i,
            descripcion: i % 2 === 0 ? 'Descripción larga con acentos: alimentación, transporte, papelería.' : null,
            fecha_registro: `2026-12-${dia} 11:00:00`,
            fecha_actualizacion: `2026-12-${dia} 11:00:00`
        });
    }

    const pdfLargo = await generarPdf.execute({
        usuario: { id: 1, nombre: 'José Ñúñez', email: 'jose@example.com' },
        tipo: 'mensual',
        fechaInicio: '2026-12-01',
        fechaFin: '2026-12-31'
    });
    assert.equal(pdfLargo.buffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdfLargo.buffer.length > pdfVacio.buffer.length);
    const contenidoAscii = pdfLargo.buffer.toString('latin1');
    assert.ok(contenidoAscii.includes('%%EOF'));

    // Caso personalizado
    const personalizado = await obtenerReporte.execute({
        usuarioId: 1,
        tipo: 'personalizado',
        fechaInicio: '2026-12-05',
        fechaFin: '2026-12-10'
    });
    assert.equal(personalizado.tipo, 'personalizado');
    assert.equal(personalizado.tipoLabel, 'Personalizado');
    assert.ok(personalizado.items.length > 0);
});

test('Perfil de usuario, cambio de contraseña y recuperación con token de un solo uso', async () => {
    const usuarioRepository = new InMemoryUsuarioRepository();
    const passwordResetTokenRepository = new InMemoryPasswordResetTokenRepository();
    const passwordHasher = new BcryptPasswordHasher();
    const tokenService = new JwtTokenService({ secret: 'secreto-de-prueba-muy-largo-para-hs256-32bytes' });

    const correosEnviados = [];
    const emailService = {
        async enviarCorreoRecuperacion(payload) {
            correosEnviados.push(payload);
        }
    };

    const registrar = new RegistrarUsuarioUseCase({ usuarioRepository, passwordHasher, tokenService });
    const login = new IniciarSesionUseCase({ usuarioRepository, passwordHasher, tokenService });
    const actualizarPerfil = new ActualizarPerfilUseCase({ usuarioRepository });
    const cambiarPassword = new CambiarPasswordUseCase({
        usuarioRepository,
        passwordHasher,
        passwordResetTokenRepository
    });
    const solicitarRecuperacion = new SolicitarRecuperacionPasswordUseCase({
        usuarioRepository,
        passwordResetTokenRepository,
        emailService,
        appUrl: 'https://tudominio.com/control-gastos',
        resetTokenExpiresMin: 30
    });
    const restablecer = new RestablecerPasswordUseCase({
        usuarioRepository,
        passwordResetTokenRepository,
        passwordHasher
    });

    const reg = await registrar.execute({
        nombre: 'Carlos López',
        email: 'carlos@example.com',
        password: 'PasswordInicial123'
    });

    // Actualizar nombre de perfil
    const perfil = await actualizarPerfil.execute({
        usuarioId: reg.usuario.id,
        datos: { nombre: '  Carlos M. López  ' }
    });
    assert.equal(perfil.nombre, 'Carlos M. López');

    await assert.rejects(
        () => actualizarPerfil.execute({ usuarioId: reg.usuario.id, datos: { nombre: '   ' } }),
        ValidationError
    );

    // Cambiar contraseña con validación de actual
    await assert.rejects(
        () => cambiarPassword.execute({
            usuarioId: reg.usuario.id,
            datos: { passwordActual: 'Incorrecta', passwordNueva: 'NuevaPassword456' }
        }),
        UnauthorizedError
    );

    await assert.rejects(
        () => cambiarPassword.execute({
            usuarioId: reg.usuario.id,
            datos: { passwordActual: 'PasswordInicial123', passwordNueva: 'PasswordInicial123' }
        }),
        ValidationError
    );

    await cambiarPassword.execute({
        usuarioId: reg.usuario.id,
        datos: { passwordActual: 'PasswordInicial123', passwordNueva: 'NuevaPassword456' }
    });

    await assert.rejects(
        () => login.execute({ email: 'carlos@example.com', password: 'PasswordInicial123' }),
        UnauthorizedError
    );
    await login.execute({ email: 'carlos@example.com', password: 'NuevaPassword456' });

    // Correo inexistente: no envía correo ni revela error
    const noExiste = await solicitarRecuperacion.execute({ email: 'nadie@example.com' });
    assert.equal(noExiste.enviado, false);
    assert.equal(correosEnviados.length, 0);

    // Correo válido: envía enlace y guarda solo hash
    const enviado = await solicitarRecuperacion.execute({ email: 'carlos@example.com' });
    assert.equal(enviado.enviado, true);
    assert.equal(correosEnviados.length, 1);

    const url = new URL(correosEnviados[0].enlace);
    const tokenPlano = url.searchParams.get('token');
    assert.ok(tokenPlano && tokenPlano.length === 64);
    assert.notEqual(passwordResetTokenRepository.tokens[0].token_hash, tokenPlano);

    // Restablecer contraseña funciona una vez
    await restablecer.execute({ token: tokenPlano, passwordNueva: 'PasswordRecuperada789' });
    await login.execute({ email: 'carlos@example.com', password: 'PasswordRecuperada789' });

    // Reusar el mismo token debe fallar
    await assert.rejects(
        () => restablecer.execute({ token: tokenPlano, passwordNueva: 'OtraPassword999' }),
        ValidationError
    );

    // Token expirado debe fallar
    await solicitarRecuperacion.execute({ email: 'carlos@example.com' });
    const tokenExpPlano = new URL(correosEnviados[1].enlace).searchParams.get('token');
    passwordResetTokenRepository.tokens[1].expira_en = new Date(Date.now() - 60000);
    await assert.rejects(
        () => restablecer.execute({ token: tokenExpPlano, passwordNueva: 'OtraPassword999' }),
        ValidationError
    );
});
