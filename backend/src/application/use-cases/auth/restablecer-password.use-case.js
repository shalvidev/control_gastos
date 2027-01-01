const crypto = require('node:crypto');
const { validarRestablecimientoPassword } = require('../../../domain/entities/usuario.entity');
const { ValidationError } = require('../../../domain/errors/domain.error');

function hashearToken(tokenPlano) {
    return crypto.createHash('sha256').update(tokenPlano).digest('hex');
}

class RestablecerPasswordUseCase {
    constructor({
        usuarioRepository,
        passwordResetTokenRepository,
        passwordHasher
    }) {
        this.usuarioRepository = usuarioRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.passwordHasher = passwordHasher;
    }

    async execute(datos) {
        const { token, passwordNueva } = validarRestablecimientoPassword(datos);
        const tokenHash = hashearToken(token);

        const registro = await this.passwordResetTokenRepository.findValidByTokenHash(tokenHash);
        if (!registro) {
            throw new ValidationError('El enlace de recuperación no es válido o ya expiró.');
        }

        const nuevoHash = await this.passwordHasher.hash(passwordNueva);
        const actualizado = await this.usuarioRepository.updatePasswordById({
            id: registro.usuario_id,
            passwordHash: nuevoHash
        });

        if (!actualizado) {
            throw new ValidationError('El enlace de recuperación no es válido o ya expiró.');
        }

        await this.passwordResetTokenRepository.markAsUsedById(registro.id);
        await this.passwordResetTokenRepository.invalidateActiveByUsuarioId(registro.usuario_id);
    }
}

module.exports = RestablecerPasswordUseCase;
