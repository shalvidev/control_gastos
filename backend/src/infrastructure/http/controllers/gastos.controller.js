class GastosController {
    constructor({
        listarGastosUseCase,
        crearGastoUseCase,
        actualizarGastoUseCase,
        eliminarGastoUseCase,
        obtenerReporteGastosUseCase,
        generarReportePdfUseCase
    }) {
        this.listarGastosUseCase = listarGastosUseCase;
        this.crearGastoUseCase = crearGastoUseCase;
        this.actualizarGastoUseCase = actualizarGastoUseCase;
        this.eliminarGastoUseCase = eliminarGastoUseCase;
        this.obtenerReporteGastosUseCase = obtenerReporteGastosUseCase;
        this.generarReportePdfUseCase = generarReportePdfUseCase;
    }

    listar = async (req, res, next) => {
        try {
            const resultado = await this.listarGastosUseCase.execute({
                usuarioId: req.user.id,
                page: req.query.page,
                limit: req.query.limit,
                q: req.query.q
            });
            return res.json(resultado);
        } catch (error) {
            next(error);
        }
    };

    crear = async (req, res, next) => {
        try {
            const gasto = await this.crearGastoUseCase.execute({
                usuarioId: req.user.id,
                datos: req.body
            });
            return res.status(201).json(gasto);
        } catch (error) {
            next(error);
        }
    };

    actualizar = async (req, res, next) => {
        try {
            const gasto = await this.actualizarGastoUseCase.execute({
                id: req.params.id,
                usuarioId: req.user.id,
                datos: req.body
            });
            return res.json(gasto);
        } catch (error) {
            next(error);
        }
    };

    eliminar = async (req, res, next) => {
        try {
            await this.eliminarGastoUseCase.execute({
                id: req.params.id,
                usuarioId: req.user.id
            });
            return res.json({
                mensaje: 'Gasto eliminado correctamente.'
            });
        } catch (error) {
            next(error);
        }
    };

    obtenerReporte = async (req, res, next) => {
        try {
            const reporte = await this.obtenerReporteGastosUseCase.execute({
                usuarioId: req.user.id,
                tipo: req.query.tipo,
                fechaInicio: req.query.fechaInicio,
                fechaFin: req.query.fechaFin
            });
            return res.json(reporte);
        } catch (error) {
            next(error);
        }
    };

    descargarReportePdf = async (req, res, next) => {
        try {
            const { buffer, nombreArchivo } = await this.generarReportePdfUseCase.execute({
                usuario: req.user,
                tipo: req.query.tipo,
                fechaInicio: req.query.fechaInicio,
                fechaFin: req.query.fechaFin
            });
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
            res.setHeader('Content-Length', buffer.length);
            return res.status(200).send(buffer);
        } catch (error) {
            next(error);
        }
    };
}

module.exports = GastosController;
