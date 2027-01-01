const { validarParametrosReporte } = require('../../../domain/entities/gasto.entity');

const ETIQUETAS_TIPO = {
    semanal: 'Semanal',
    quincenal: 'Quincenal',
    mensual: 'Mensual',
    personalizado: 'Personalizado'
};

function formatearFechaCorta(fechaIso) {
    const [anio, mes, dia] = fechaIso.split('-');
    return `${dia}/${mes}/${anio}`;
}

class ObtenerReporteGastosUseCase {
    constructor({ gastoRepository }) {
        this.gastoRepository = gastoRepository;
    }

    async execute({ usuarioId, tipo, fechaInicio, fechaFin }) {
        const params = validarParametrosReporte({ tipo, fechaInicio, fechaFin });

        const items = await this.gastoRepository.findByUsuarioIdAndDateRange({
            usuarioId,
            fechaInicio: params.fechaInicio,
            fechaFin: params.fechaFin
        });

        const totalRegistros = items.length;
        const totalMonto = Math.round(
            items.reduce((sum, item) => sum + Number(item.precio || 0), 0) * 100
        ) / 100;
        const promedioMonto = totalRegistros > 0
            ? Math.round((totalMonto / totalRegistros) * 100) / 100
            : 0;

        return {
            tipo: params.tipo,
            tipoLabel: ETIQUETAS_TIPO[params.tipo],
            fechaInicio: params.fechaInicio,
            fechaFin: params.fechaFin,
            etiquetaPeriodo: `${formatearFechaCorta(params.fechaInicio)} - ${formatearFechaCorta(params.fechaFin)}`,
            resumen: {
                totalRegistros,
                totalMonto,
                promedioMonto
            },
            items
        };
    }
}

module.exports = ObtenerReporteGastosUseCase;
