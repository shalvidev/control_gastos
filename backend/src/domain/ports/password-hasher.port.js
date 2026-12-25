/**
 * Puerto para cifrado y verificación de contraseñas.
 */
class PasswordHasherPort {
    async hash() {
        throw new Error('Método hash no implementado.');
    }

    async compare() {
        throw new Error('Método compare no implementado.');
    }

    async compareDummy() {
        throw new Error('Método compareDummy no implementado.');
    }
}

module.exports = PasswordHasherPort;
