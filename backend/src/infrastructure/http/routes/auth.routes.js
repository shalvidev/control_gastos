const express = require('express');
const { crearLimiteAutenticacion } = require('../middlewares/security.middleware');

function crearAuthRoutes({ authController, verificarToken }) {
    const router = express.Router();
    const limiteAutenticacion = crearLimiteAutenticacion();

    router.post('/register', limiteAutenticacion, authController.register);
    router.post('/login', limiteAutenticacion, authController.login);
    router.post('/logout', authController.logout);
    router.post('/forgot-password', limiteAutenticacion, authController.solicitarRecuperacion);
    router.post('/reset-password', limiteAutenticacion, authController.restablecerPassword);
    router.get('/me', verificarToken, authController.me);
    router.put('/profile', verificarToken, authController.actualizarPerfil);
    router.put('/password', verificarToken, limiteAutenticacion, authController.cambiarPassword);

    return router;
}

module.exports = { crearAuthRoutes };
