/**
 * Puerto de repositorio de gastos (contrato de salida).
 */
class GastoRepositoryPort {
    async findAllByUsuarioId() {
        throw new Error('Método findAllByUsuarioId no implementado.');
    }

    async findPaginatedByUsuarioId() {
        throw new Error('Método findPaginatedByUsuarioId no implementado.');
    }

    async findByUsuarioIdAndDateRange() {
        throw new Error('Método findByUsuarioIdAndDateRange no implementado.');
    }

    async create() {
        throw new Error('Método create no implementado.');
    }

    async updateByIdAndUsuarioId() {
        throw new Error('Método updateByIdAndUsuarioId no implementado.');
    }

    async deleteByIdAndUsuarioId() {
        throw new Error('Método deleteByIdAndUsuarioId no implementado.');
    }
}

module.exports = GastoRepositoryPort;
