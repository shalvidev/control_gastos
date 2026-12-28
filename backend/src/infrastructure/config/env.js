const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

function cargarConfiguracion() {
    const nodeEnv = process.env.NODE_ENV || 'development';
    const esProduccion = nodeEnv === 'production';
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        console.error('Error: falta configurar JWT_SECRET en el archivo .env');
        process.exit(1);
    }

    if (jwtSecret.length < 32) {
        if (esProduccion) {
            console.error('Error: JWT_SECRET debe tener al menos 32 caracteres en producción.');
            process.exit(1);
        }
        console.warn('Advertencia: JWT_SECRET tiene menos de 32 caracteres. Usa una clave más larga en producción.');
    }

    const origenesPermitidos = (process.env.CORS_ORIGIN || 'http://localhost:4200')
        .split(',')
        .map(origen => origen.trim())
        .filter(Boolean);

    return {
        nodeEnv,
        esProduccion,
        port: Number(process.env.PORT || 3000),
        jwtSecret,
        trustProxy: process.env.TRUST_PROXY === 'true',
        origenesPermitidos,
        db: {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        }
    };
}

module.exports = { cargarConfiguracion };
