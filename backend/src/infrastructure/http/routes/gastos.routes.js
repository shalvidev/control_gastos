const express = require('express');

function crearGastosRoutes({ gastosController, verificarToken }) {
    const router = express.Router();

    router.use(verificarToken);

    router.get('/', gastosController.listar);
    router.get('/reporte', gastosController.obtenerReporte);
    router.get('/reporte/pdf', gastosController.descargarReportePdf);
    router.post('/', gastosController.crear);
    router.put('/:id', gastosController.actualizar);
    router.delete('/:id', gastosController.eliminar);

    return router;
}

module.exports = { crearGastosRoutes };
