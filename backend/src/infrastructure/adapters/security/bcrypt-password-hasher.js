const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const PasswordHasherPort = require('../../../domain/ports/password-hasher.port');

const BCRYPT_ROUNDS = 12;
const HASH_DUMMY = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_ROUNDS);

class BcryptPasswordHasher extends PasswordHasherPort {
    async hash(plainPassword) {
        return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
    }

    async compare(plainPassword, passwordHash) {
        return bcrypt.compare(plainPassword, passwordHash);
    }

    async compareDummy(plainPassword) {
        return bcrypt.compare(plainPassword, HASH_DUMMY);
    }
}

module.exports = BcryptPasswordHasher;
