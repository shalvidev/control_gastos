const UsuarioRepositoryPort = require('../../../domain/ports/usuario.repository.port');
const { ConflictError } = require('../../../domain/errors/domain.error');

class MySqlUsuarioRepository extends UsuarioRepositoryPort {
    constructor(pool) {
        super();
        this.pool = pool;
    }

    async findByEmail(email) {
        const [usuarios] = await this.pool.execute(
            `SELECT id, nombre, email, password_hash
             FROM usuarios
             WHERE email = ?`,
            [email]
        );
        return usuarios[0] || null;
    }

    async findById(id) {
        const [usuarios] = await this.pool.execute(
            `SELECT id, nombre, email, password_hash, fecha_registro
             FROM usuarios
             WHERE id = ?`,
            [id]
        );
        return usuarios[0] || null;
    }

    async findPublicById(id) {
        const [usuarios] = await this.pool.execute(
            `SELECT id, nombre, email, fecha_registro
             FROM usuarios
             WHERE id = ?`,
            [id]
        );
        return usuarios[0] || null;
    }

    async existsByEmail(email) {
        const [existentes] = await this.pool.execute(
            'SELECT id FROM usuarios WHERE email = ?',
            [email]
        );
        return existentes.length > 0;
    }

    async create({ nombre, email, passwordHash }) {
        try {
            const [resultado] = await this.pool.execute(
                `INSERT INTO usuarios (nombre, email, password_hash)
                 VALUES (?, ?, ?)`,
                [nombre, email, passwordHash]
            );

            return {
                id: resultado.insertId,
                nombre,
                email
            };
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new ConflictError('No fue posible crear la cuenta con esos datos.');
            }
            throw error;
        }
    }

    async updateNombreById({ id, nombre }) {
        const [resultado] = await this.pool.execute(
            'UPDATE usuarios SET nombre = ? WHERE id = ?',
            [nombre, id]
        );
        if (resultado.affectedRows === 0) {
            return null;
        }
        return this.findPublicById(id);
    }

    async updatePasswordById({ id, passwordHash }) {
        const [resultado] = await this.pool.execute(
            'UPDATE usuarios SET password_hash = ? WHERE id = ?',
            [passwordHash, id]
        );
        return resultado.affectedRows > 0;
    }
}

module.exports = MySqlUsuarioRepository;
