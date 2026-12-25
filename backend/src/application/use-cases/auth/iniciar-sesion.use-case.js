const { validarCredenciales } = require('../../../domain/entities/usuario.entity');
const { UnauthorizedError } = require('../../../domain/errors/domain.error');

class IniciarSesionUseCase {
    constructor({ usuarioRepository, passwordHasher, tokenService }) {
        this.usuarioRepository = usuarioRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
    }

    async execute(input) {
        const { email, password } = validarCredenciales(input);

        const usuarioEncontrado = await this.usuarioRepository.findByEmail(email);
        if (!usuarioEncontrado) {
            await this.passwordHasher.compareDummy(password);
            throw new UnauthorizedError('Correo o contraseña incorrectos.');
        }

        const passwordValida = await this.passwordHasher.compare(
            password,
            usuarioEncontrado.password_hash
        );

        if (!passwordValida) {
            throw new UnauthorizedError('Correo o contraseña incorrectos.');
        }

        const usuario = {
            id: usuarioEncontrado.id,
            nombre: usuarioEncontrado.nombre,
            email: usuarioEncontrado.email
        };

        const token = this.tokenService.sign({ id: usuario.id });

        return { usuario, token };
    }
}

module.exports = IniciarSesionUseCase;
