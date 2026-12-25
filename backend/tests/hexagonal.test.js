const test = require('node:test');
const assert = require('node:assert/strict');

const RegistrarUsuarioUseCase = require('../src/application/use-cases/auth/registrar-usuario.use-case');
const IniciarSesionUseCase = require('../src/application/use-cases/auth/iniciar-sesion.use-case');
const VerificarSesionUseCase = require('../src/application/use-cases/auth/verificar-sesion.use-case');
const ListarGastosUseCase = require('../src/application/use-cases/gastos/listar-gastos.use-case');
const CrearGastoUseCase = require('../src/application/use-cases/gastos/crear-gasto.use-case');
const ActualizarGastoUseCase = require('../src/application/use-cases/gastos/actualizar-gasto.use-case');
const EliminarGastoUseCase = require('../src/application/use-cases/gastos/eliminar-gasto.use-case');

const BcryptPasswordHasher = require('../src/infrastructure/adapters/security/bcrypt-password-hasher');
const JwtTokenService = require('../src/infrastructure/adapters/security/jwt-token.service');
const { ValidationError, UnauthorizedError, NotFoundError, ConflictError } = require('../src/domain/errors/domain.error');

class InMemoryUsuarioRepository {
    constructor() {
        this.usuarios = [];
        this.nextId = 1;
    }

    async findByEmail(email) {
        return this.usuarios.find(u => u.email === email) || null;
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
}

class InMemoryGastoRepository {
    constructor() {
        this.gastos = [];
        this.nextId = 1;
    }

    async findAllByUsuarioId(usuarioId) {
        return this.gastos.filter(g => g.usuario_id === usuarioId);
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
