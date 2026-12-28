const { UnauthorizedError } = require('../../../domain/errors/domain.error');

class VerificarSesionUseCase {
    constructor({ usuarioRepository, tokenService }) {
        this.usuarioRepository = usuarioRepository;
        this.tokenService = tokenService;
    }

    async execute(token) {
        if (!token || typeof token !== 'string') {
            throw new UnauthorizedError('No has iniciado sesión');
        }

        const decoded = this.tokenService.verify(token);
        if (!decoded || !Number.isInteger(decoded.id) || decoded.id <= 0) {
            throw new UnauthorizedError('Sesión inválida o expirada');
        }

        const usuario = await this.usuarioRepository.findPublicById(decoded.id);
        if (!usuario) {
            throw new UnauthorizedError('Sesión inválida o expirada');
        }

        return usuario;
    }
}

module.exports = VerificarSesionUseCase;
