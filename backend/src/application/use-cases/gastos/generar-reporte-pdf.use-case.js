class GenerarReportePdfUseCase {
    constructor({ obtenerReporteGastosUseCase, reportGenerator }) {
        this.obtenerReporteGastosUseCase = obtenerReporteGastosUseCase;
        this.reportGenerator = reportGenerator;
    }

    async execute({ usuario, tipo, fechaInicio, fechaFin, generadoEn = new Date() }) {
        const reporte = await this.obtenerReporteGastosUseCase.execute({
            usuarioId: usuario.id,
            tipo,
            fechaInicio,
            fechaFin
        });

        const buffer = await this.reportGenerator.generarReporteGastosPdf({
            usuario: {
                nombre: usuario.nombre || 'Usuario',
                email: usuario.email || ''
            },
            reporte,
            generadoEn
        });

        const nombreArchivo = `reporte-gastos-${reporte.tipo}-${reporte.fechaInicio}-a-${reporte.fechaFin}.pdf`;

        return {
            buffer,
            nombreArchivo,
            reporte
        };
    }
}

module.exports = GenerarReportePdfUseCase;
