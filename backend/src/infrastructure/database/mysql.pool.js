const mysql = require('mysql2/promise');

function crearPoolMysql(dbConfig) {
    return mysql.createPool({
        host: dbConfig.host,
        port: Number(dbConfig.port || 3306),
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });
}

module.exports = { crearPoolMysql };
