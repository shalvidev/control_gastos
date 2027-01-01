const PasswordResetTokenRepositoryPort = require('../../../domain/ports/password-reset-token.repository.port');

class MySqlPasswordResetTokenRepository extends PasswordResetTokenRepositoryPort {
    constructor(pool) {
        super();
        this.pool = pool;
    }

    async invalidateActiveByUsuarioId(usuarioId) {
        await this.pool.execute(
            `UPDATE password_reset_tokens
             SET usado_en = NOW()
             WHERE usuario_id = ? AND usado_en IS NULL`,
            [usuarioId]
        );
    }

    async create({ usuarioId, tokenHash, expiraEn }) {
        const [resultado] = await this.pool.execute(
            `INSERT INTO password_reset_tokens (usuario_id, token_hash, expira_en)
             VALUES (?, ?, ?)`,
            [usuarioId, tokenHash, expiraEn]
        );
        return resultado.insertId;
    }

    async findValidByTokenHash(tokenHash) {
        const [rows] = await this.pool.execute(
            `SELECT id, usuario_id, token_hash, expira_en, usado_en
             FROM password_reset_tokens
             WHERE token_hash = ?
               AND usado_en IS NULL
               AND expira_en > NOW()
             LIMIT 1`,
            [tokenHash]
        );
        return rows[0] || null;
    }

    async markAsUsedById(id) {
        await this.pool.execute(
            'UPDATE password_reset_tokens SET usado_en = NOW() WHERE id = ?',
            [id]
        );
    }
}

module.exports = MySqlPasswordResetTokenRepository;
