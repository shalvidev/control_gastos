const GastoRepositoryPort = require('../../../domain/ports/gasto.repository.port');

const COLUMNAS_GASTO = 'id, producto, precio, descripcion, fecha_registro, fecha_actualizacion';

function escaparLike(texto) {
    return texto.replace(/[!%_]/g, '!$&');
}

class MySqlGastoRepository extends GastoRepositoryPort {
    constructor(pool) {
        super();
        this.pool = pool;
    }

    async findAllByUsuarioId(usuarioId) {
        const [rows] = await this.pool.execute(
            `SELECT ${COLUMNAS_GASTO}
             FROM gastos
             WHERE usuario_id = ?
             ORDER BY fecha_registro DESC, id DESC`,
            [usuarioId]
        );
        return rows;
    }

    async findPaginatedByUsuarioId({ usuarioId, limit, offset, q }) {
        const limitSeguro = Math.trunc(limit);
        const offsetSeguro = Math.trunc(offset);

        if (
            !Number.isInteger(limitSeguro) ||
            limitSeguro < 1 ||
            !Number.isInteger(offsetSeguro) ||
            offsetSeguro < 0
        ) {
            throw new Error('Parámetros de paginación inválidos.');
        }

        const [resumenRows] = await this.pool.execute(
            `SELECT COUNT(*) AS totalRegistros,
                    COALESCE(SUM(precio), 0) AS totalMonto
             FROM gastos
             WHERE usuario_id = ?`,
            [usuarioId]
        );

        const totalRegistros = Number(resumenRows[0]?.totalRegistros || 0);
        const totalMonto = Number(resumenRows[0]?.totalMonto || 0);

        let whereSql = 'WHERE usuario_id = ?';
        const params = [usuarioId];

        if (q) {
            const patron = `%${escaparLike(q)}%`;
            whereSql += " AND (producto LIKE ? ESCAPE '!' OR COALESCE(descripcion, '') LIKE ? ESCAPE '!')";
            params.push(patron, patron);
        }

        let totalFiltrados = totalRegistros;
        if (q) {
            const [countRows] = await this.pool.execute(
                `SELECT COUNT(*) AS total
                 FROM gastos
                 ${whereSql}`,
                params
            );
            totalFiltrados = Number(countRows[0]?.total || 0);
        }

        const [items] = await this.pool.execute(
            `SELECT ${COLUMNAS_GASTO}
             FROM gastos
             ${whereSql}
             ORDER BY fecha_registro DESC, id DESC
             LIMIT ${limitSeguro} OFFSET ${offsetSeguro}`,
            params
        );

        return {
            items,
            totalFiltrados,
            totalRegistros,
            totalMonto
        };
    }

    async findByUsuarioIdAndDateRange({ usuarioId, fechaInicio, fechaFin }) {
        const [rows] = await this.pool.execute(
            `SELECT ${COLUMNAS_GASTO}
             FROM gastos
             WHERE usuario_id = ?
               AND fecha_registro >= ?
               AND fecha_registro < DATE_ADD(?, INTERVAL 1 DAY)
             ORDER BY fecha_registro ASC, id ASC`,
            [usuarioId, `${fechaInicio} 00:00:00`, fechaFin]
        );
        return rows;
    }

    async create({ usuarioId, producto, precio, descripcion }) {
        const [result] = await this.pool.execute(
            `INSERT INTO gastos
             (usuario_id, producto, precio, descripcion)
             VALUES (?, ?, ?, ?)`,
            [usuarioId, producto, precio, descripcion]
        );

        const [rows] = await this.pool.execute(
            `SELECT ${COLUMNAS_GASTO}
             FROM gastos
             WHERE id = ? AND usuario_id = ?`,
            [result.insertId, usuarioId]
        );
        return rows[0];
    }

    async updateByIdAndUsuarioId({ id, usuarioId, producto, precio, descripcion }) {
        const [existentes] = await this.pool.execute(
            'SELECT id FROM gastos WHERE id = ? AND usuario_id = ?',
            [id, usuarioId]
        );

        if (existentes.length === 0) {
            return null;
        }

        await this.pool.execute(
            `UPDATE gastos
             SET producto = ?, precio = ?, descripcion = ?
             WHERE id = ? AND usuario_id = ?`,
            [producto, precio, descripcion, id, usuarioId]
        );

        const [rows] = await this.pool.execute(
            `SELECT ${COLUMNAS_GASTO}
             FROM gastos
             WHERE id = ? AND usuario_id = ?`,
            [id, usuarioId]
        );
        return rows[0] || null;
    }

    async deleteByIdAndUsuarioId({ id, usuarioId }) {
        const [result] = await this.pool.execute(
            'DELETE FROM gastos WHERE id = ? AND usuario_id = ?',
            [id, usuarioId]
        );
        return result.affectedRows > 0;
    }
}

module.exports = MySqlGastoRepository;
