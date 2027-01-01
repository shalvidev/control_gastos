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

function validarNombrePerfil({ nombre } = {}) {
    if (typeof nombre !== 'string') {
        throw new ValidationError('El nombre es obligatorio.');
    }

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio || nombreLimpio.length > MAX_NOMBRE_LEN) {
        throw new ValidationError('El nombre es obligatorio y no debe superar 100 caracteres.');
    }

    return { nombre: nombreLimpio };
}

function validarPasswordNueva(password, mensajeObligatorio = 'La nueva contraseña es obligatoria.') {
    if (typeof password !== 'string' || !password) {
        throw new ValidationError(mensajeObligatorio);
    }

    if (
        password.length < MIN_PASSWORD_LEN ||
        Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
    ) {
        throw new ValidationError(
            'La contraseña debe tener al menos 8 caracteres y no superar 72 bytes.'
        );
    }

    return password;
}

function validarCambioPassword({ passwordActual, passwordNueva } = {}) {
    if (typeof passwordActual !== 'string' || !passwordActual) {
        throw new ValidationError('Debes ingresar tu contraseña actual.');
    }

    if (Buffer.byteLength(passwordActual, 'utf8') > MAX_PASSWORD_BYTES) {
        throw new UnauthorizedError('La contraseña actual es incorrecta.');
    }

    const nuevaValida = validarPasswordNueva(passwordNueva, 'Debes ingresar la nueva contraseña.');
    if (passwordActual === nuevaValida) {
        throw new ValidationError('La nueva contraseña debe ser diferente a la actual.');
    }

    return {
        passwordActual,
        passwordNueva: nuevaValida
    };
}

function validarSolicitudRecuperacion({ email } = {}) {
    if (typeof email !== 'string' || !email.trim()) {
        throw new ValidationError('Ingresa tu correo electrónico.');
    }

    const emailLimpio = email.trim().toLowerCase();
    if (emailLimpio.length > MAX_EMAIL_LEN || !EMAIL_REGEX.test(emailLimpio)) {
        throw new ValidationError('Ingresa un correo electrónico válido.');
    }

    return { email: emailLimpio };
}

function validarRestablecimientoPassword({ token, passwordNueva } = {}) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token.trim())) {
        throw new ValidationError('El enlace de recuperación no es válido.');
    }

    const nuevaValida = validarPasswordNueva(passwordNueva, 'Debes ingresar la nueva contraseña.');

    return {
        token: token.trim().toLowerCase(),
        passwordNueva: nuevaValida
    };
}

module.exports = {
    validarRegistro,
    validarCredenciales,
    validarNombrePerfil,
    validarCambioPassword,
    validarSolicitudRecuperacion,
    validarRestablecimientoPassword
};
