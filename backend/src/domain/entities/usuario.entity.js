const { ValidationError, UnauthorizedError } = require('../errors/domain.error');

const MAX_NOMBRE_LEN = 100;
const MAX_EMAIL_LEN = 190;
const MIN_PASSWORD_LEN = 8;
const MAX_PASSWORD_BYTES = 72;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarRegistro({ nombre, email, password } = {}) {
    if (
        typeof nombre !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string'
    ) {
        throw new ValidationError('Debes proporcionar nombre, correo y contraseña.');
    }

    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim().toLowerCase();

    if (!nombreLimpio || nombreLimpio.length > MAX_NOMBRE_LEN) {
        throw new ValidationError('El nombre es obligatorio y no debe superar 100 caracteres.');
    }

    if (emailLimpio.length > MAX_EMAIL_LEN || !EMAIL_REGEX.test(emailLimpio)) {
        throw new ValidationError('Ingresa un correo electrónico válido.');
    }

    if (
        password.length < MIN_PASSWORD_LEN ||
        Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
    ) {
        throw new ValidationError(
            'La contraseña debe tener al menos 8 caracteres y no superar 72 bytes.'
        );
    }

    return {
        nombre: nombreLimpio,
        email: emailLimpio,
        password
    };
}

function validarCredenciales({ email, password } = {}) {
    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        !password
    ) {
        throw new ValidationError('Correo y contraseña son obligatorios.');
    }

    if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
        throw new UnauthorizedError('Correo o contraseña incorrectos.');
    }

    return {
        email: email.trim().toLowerCase(),
        password
    };
}

module.exports = {
    validarRegistro,
    validarCredenciales
};
