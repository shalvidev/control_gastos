const jwt = require('jsonwebtoken');
const TokenServicePort = require('../../../domain/ports/token-service.port');
const { UnauthorizedError } = require('../../../domain/errors/domain.error');

class JwtTokenService extends TokenServicePort {
    constructor({ secret, expiresIn = '8h' }) {
        super();
        this.secret = secret;
        this.expiresIn = expiresIn;
    }

    sign(payload) {
        return jwt.sign(payload, this.secret, {
            expiresIn: this.expiresIn,
            algorithm: 'HS256'
        });
    }

    verify(token) {
        try {
            return jwt.verify(token, this.secret, {
                algorithms: ['HS256']
            });
        } catch {
            throw new UnauthorizedError('Sesión inválida o expirada');
        }
    }
}

module.exports = JwtTokenService;
