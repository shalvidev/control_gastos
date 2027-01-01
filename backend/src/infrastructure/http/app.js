const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const {
    crearCabecerasSeguridad,
    crearValidacionOrigenApi,
    crearLimiteGeneralApi
} = require('./middlewares/security.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error-handler.middleware');

function crearApp({ config, authRouter, gastosRouter }) {
    const app = express();

    app.disable('x-powered-by');

    if (config.trustProxy) {
        app.set('trust proxy', 1);
    }

    app.use(crearCabecerasSeguridad(config.esProduccion));

    app.use(cors({
        origin(origin, callback) {
            if (!origin || config.origenesPermitidos.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error('Origen no permitido por CORS'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type'],
        exposedHeaders: ['Content-Disposition']
    }));

    app.use('/api', crearValidacionOrigenApi(config.origenesPermitidos));
    app.use('/api', crearLimiteGeneralApi());
    app.use(express.json({ limit: '16kb' }));
    app.use(cookieParser());

    // Ruta de prueba
    app.get('/', (req, res) => {
        res.json({
            mensaje: 'API de Control de Gastos funcionando'
        });
    });

    // Rutas de autenticación y gastos
    app.use('/api/auth', authRouter);
    app.use('/api/gastos', gastosRouter);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}

module.exports = { crearApp };
