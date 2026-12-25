const express = require('express');

function crearGastosRoutes({ gastosController, verificarToken }) {
    const router = express.Router();

    router.use(verificarToken);

    router.get('/', gastosController.listar);
    router.post('/', gastosController.crear);
    router.put('/:id', gastosController.actualizar);
    router.delete('/:id', gastosController.eliminar);

    return router;
}

module.exports = { crearGastosRoutes };
