const { rateLimit } = require('express-rate-limit');

function crearCabecerasSeguridad(esProduccion) {
    return (req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");

        if (esProduccion) {
            res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        next();
    };
}

function crearValidacionOrigenApi(origenesPermitidos) {
    const metodosMutables = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

    return (req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');

        if (metodosMutables.has(req.method) && req.headers.origin) {
            if (!origenesPermitidos.includes(req.headers.origin)) {
                return res.status(403).json({
                    mensaje: 'Origen de solicitud no permitido.'
                });
            }
        }

        next();
    };
}

function crearLimiteGeneralApi() {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 120,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: {
            mensaje: 'Demasiadas solicitudes. Intenta nuevamente más tarde.'
        }
    });
}

function crearLimiteAutenticacion() {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: {
            mensaje: 'Demasiados intentos. Intenta nuevamente más tarde.'
        }
    });
}

module.exports = {
    crearCabecerasSeguridad,
    crearValidacionOrigenApi,
    crearLimiteGeneralApi,
    crearLimiteAutenticacion
};
