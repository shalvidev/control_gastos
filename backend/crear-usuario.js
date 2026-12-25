const { cargarConfiguracion } = require('./src/infrastructure/config/env');
const { crearPoolMysql } = require('./src/infrastructure/database/mysql.pool');
const BcryptPasswordHasher = require('./src/infrastructure/adapters/security/bcrypt-password-hasher');

async function crearUsuarioPrueba() {
    const config = cargarConfiguracion();
    const pool = crearPoolMysql(config.db);
    const passwordHasher = new BcryptPasswordHasher();
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const nombre = 'Usuario de Prueba';
        const email = 'prueba@controlgastos.com';
        const password = 'Prueba12345';

        const passwordHash = await passwordHasher.hash(password);

        await connection.execute(
            `INSERT INTO usuarios (nombre, email, password_hash)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                nombre = VALUES(nombre),
                password_hash = VALUES(password_hash)`,
            [nombre, email, passwordHash]
        );

        const [usuarios] = await connection.execute(
            'SELECT id FROM usuarios WHERE email = ?',
            [email]
        );

        const usuarioId = usuarios[0].id;

        const [resultado] = await connection.execute(
            `UPDATE gastos
             SET usuario_id = ?
             WHERE usuario_id IS NULL`,
            [usuarioId]
        );

        await connection.commit();

        console.log('Usuario de prueba creado correctamente.');
        console.log('ID del usuario:', usuarioId);
        console.log('Correo:', email);
        console.log('Contraseña:', password);
        console.log('Gastos asignados:', resultado.affectedRows);
    } catch (error) {
        await connection.rollback();
        console.error('Error al crear usuario:', error.message);
    } finally {
        connection.release();
        await pool.end();
    }
}

crearUsuarioPrueba();
