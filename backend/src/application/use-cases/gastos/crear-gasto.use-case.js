const { validarDatosGasto } = require('../../../domain/entities/gasto.entity');

class CrearGastoUseCase {
    constructor({ gastoRepository }) {
        this.gastoRepository = gastoRepository;
    }

    async execute({ usuarioId, datos }) {
        const gastoValido = validarDatosGasto(datos);
        return this.gastoRepository.create({
            usuarioId,
            ...gastoValido
        });
    }
}

module.exports = CrearGastoUseCase;
