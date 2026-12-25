const { validarParametrosPaginacion } = require('../../../domain/entities/gasto.entity');

class ListarGastosUseCase {
    constructor({ gastoRepository }) {
        this.gastoRepository = gastoRepository;
    }

    async execute({ usuarioId, page, limit, q }) {
        const params = validarParametrosPaginacion({ page, limit, q });

        const {
            items,
            totalFiltrados,
            totalRegistros,
            totalMonto
        } = await this.gastoRepository.findPaginatedByUsuarioId({
            usuarioId,
            limit: params.limit,
            offset: params.offset,
            q: params.q
        });

        return {
            items,
            pagination: {
                page: params.page,
                limit: params.limit,
                totalItems: totalFiltrados,
                totalPages: Math.max(1, Math.ceil(totalFiltrados / params.limit))
            },
            resumen: {
                totalRegistros,
                totalMonto
            }
        };
    }
}

module.exports = ListarGastosUseCase;
