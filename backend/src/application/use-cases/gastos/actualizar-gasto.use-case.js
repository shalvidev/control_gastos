const { validarIdGasto, validarDatosGasto } = require('../../../domain/entities/gasto.entity');
const { NotFoundError } = require('../../../domain/errors/domain.error');

class ActualizarGastoUseCase {
    constructor({ gastoRepository }) {
        this.gastoRepository = gastoRepository;
    }

    async execute({ id, usuarioId, datos }) {
        const gastoId = validarIdGasto(id);
        const gastoValido = validarDatosGasto(datos);

        const actualizado = await this.gastoRepository.updateByIdAndUsuarioId({
            id: gastoId,
            usuarioId,
            ...gastoValido
        });

        if (!actualizado) {
            throw new NotFoundError('Gasto no encontrado.');
        }

        return actualizado;
    }
}

module.exports = ActualizarGastoUseCase;
