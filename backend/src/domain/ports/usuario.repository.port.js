/**
 * Puerto de repositorio de usuarios (contrato de salida).
 * Toda implementación debe proveer:
 * - findByEmail(email) -> Promise<{ id, nombre, email, password_hash } | null>
 * - findPublicById(id) -> Promise<{ id, nombre, email, fecha_registro } | null>
 * - existsByEmail(email) -> Promise<boolean>
 * - create({ nombre, email, passwordHash }) -> Promise<{ id, nombre, email }>
 */
class UsuarioRepositoryPort {
    async findByEmail() {
        throw new Error('Método findByEmail no implementado.');
    }

    async findById() {
        throw new Error('Método findById no implementado.');
    }

    async findPublicById() {
        throw new Error('Método findPublicById no implementado.');
    }

    async existsByEmail() {
        throw new Error('Método existsByEmail no implementado.');
    }

    async create() {
        throw new Error('Método create no implementado.');
    }

    async updateNombreById() {
        throw new Error('Método updateNombreById no implementado.');
    }

    async updatePasswordById() {
        throw new Error('Método updatePasswordById no implementado.');
    }
}

module.exports = UsuarioRepositoryPort;
