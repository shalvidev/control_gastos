const { validarCambioPassword } = require('../../../domain/entities/usuario.entity');
const { NotFoundError, UnauthorizedError } = require('../../../domain/errors/domain.error');

class CambiarPasswordUseCase {
    constructor({ usuarioRepository, passwordHasher, passwordResetTokenRepository }) {
        this.usuarioRepository = usuarioRepository;
        this.passwordHasher = passwordHasher;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
    }

    async execute({ usuarioId, datos }) {
        const { passwordActual, passwordNueva } = validarCambioPassword(datos);

        const usuario = await this.usuarioRepository.findById(usuarioId);
        if (!usuario) {
            throw new NotFoundError('Usuario no encontrado.');
        }

        const coincide = await this.passwordHasher.compare(passwordActual, usuario.password_hash);
        if (!coincide) {
            throw new UnauthorizedError('La contraseña actual es incorrecta.');
        }

        const nuevoHash = await this.passwordHasher.hash(passwordNueva);
        await this.usuarioRepository.updatePasswordById({
            id: usuarioId,
            passwordHash: nuevoHash
        });

        if (this.passwordResetTokenRepository) {
            await this.passwordResetTokenRepository.invalidateActiveByUsuarioId(usuarioId);
        }
    }
}

module.exports = CambiarPasswordUseCase;
