const { validarIdGasto } = require('../../../domain/entities/gasto.entity');
const { NotFoundError } = require('../../../domain/errors/domain.error');

class EliminarGastoUseCase {
    constructor({ gastoRepository }) {
        this.gastoRepository = gastoRepository;
    }

    async execute({ id, usuarioId }) {
        const gastoId = validarIdGasto(id);

        const eliminado = await this.gastoRepository.deleteByIdAndUsuarioId({
            id: gastoId,
            usuarioId
        });

        if (!eliminado) {
            throw new NotFoundError('Gasto no encontrado.');
        }
    }
}

module.exports = EliminarGastoUseCase;
