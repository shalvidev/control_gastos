const express = require('express');
const { crearLimiteAutenticacion } = require('../middlewares/security.middleware');

function crearAuthRoutes({ authController, verificarToken }) {
    const router = express.Router();
    const limiteAutenticacion = crearLimiteAutenticacion();

    router.post('/register', limiteAutenticacion, authController.register);
    router.post('/login', limiteAutenticacion, authController.login);
    router.post('/logout', authController.logout);
    router.get('/me', verificarToken, authController.me);

    return router;
}

module.exports = { crearAuthRoutes };
