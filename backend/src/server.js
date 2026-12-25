const { cargarConfiguracion } = require('./infrastructure/config/env');
const { crearPoolMysql } = require('./infrastructure/database/mysql.pool');
const { crearAplicacionHexagonal } = require('./container');

const config = cargarConfiguracion();
const pool = crearPoolMysql(config.db);
const app = crearAplicacionHexagonal({ config, pool });

async function iniciarServidor() {
    try {
        await pool.query('SELECT 1');

        console.log('Conexión a MySQL exitosa');

        app.listen(config.port, () => {
            console.log(`Servidor ejecutándose en http://localhost:${config.port}`);
        });
    } catch (error) {
        console.error('Error al conectar con MySQL:', error.message);
        process.exit(1);
    }
}

iniciarServidor();
