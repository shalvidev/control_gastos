const { validarNombrePerfil } = require('../../../domain/entities/usuario.entity');
const { NotFoundError } = require('../../../domain/errors/domain.error');

class ActualizarPerfilUseCase {
    constructor({ usuarioRepository }) {
        this.usuarioRepository = usuarioRepository;
    }

    async execute({ usuarioId, datos }) {
        const { nombre } = validarNombrePerfil(datos);
        const actualizado = await this.usuarioRepository.updateNombreById({
            id: usuarioId,
            nombre
        });

        if (!actualizado) {
            throw new NotFoundError('Usuario no encontrado.');
        }

        return actualizado;
    }
}

module.exports = ActualizarPerfilUseCase;
