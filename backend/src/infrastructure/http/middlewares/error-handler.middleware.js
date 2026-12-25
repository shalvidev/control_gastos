const { DomainError } = require('../../../domain/errors/domain.error');

const HTTP_STATUS_BY_CODE = {
    VALIDATION_ERROR: 400,
    UNAUTHORIZED: 401,
    NOT_FOUND: 404,
    CONFLICT: 409
};

function notFoundHandler(req, res) {
    return res.status(404).json({
        mensaje: 'Ruta no encontrada.'
    });
}

function errorHandler(err, req, res, next) {
    if (err instanceof DomainError) {
        const status = HTTP_STATUS_BY_CODE[err.code] || 400;
        return res.status(status).json({
            mensaje: err.message
        });
    }

    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            mensaje: 'Cuerpo JSON inválido.'
        });
    }

    if (err && err.message === 'Origen no permitido por CORS') {
        return res.status(403).json({
            mensaje: 'Origen no permitido.'
        });
    }

    console.error('Error no controlado:', err?.message || err);
    return res.status(500).json({
        mensaje: 'Error interno del servidor.'
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
