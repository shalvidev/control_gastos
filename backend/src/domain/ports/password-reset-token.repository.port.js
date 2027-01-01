/**
 * Puerto de repositorio de tokens de recuperación de contraseña.
 */
class PasswordResetTokenRepositoryPort {
    async invalidateActiveByUsuarioId() {
        throw new Error('Método invalidateActiveByUsuarioId no implementado.');
    }

    async create() {
        throw new Error('Método create no implementado.');
    }

    async findValidByTokenHash() {
        throw new Error('Método findValidByTokenHash no implementado.');
    }

    async markAsUsedById() {
        throw new Error('Método markAsUsedById no implementado.');
    }
}

module.exports = PasswordResetTokenRepositoryPort;
