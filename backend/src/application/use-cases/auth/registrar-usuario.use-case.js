const { validarRegistro } = require('../../../domain/entities/usuario.entity');
const { ConflictError } = require('../../../domain/errors/domain.error');

class RegistrarUsuarioUseCase {
    constructor({ usuarioRepository, passwordHasher, tokenService }) {
        this.usuarioRepository = usuarioRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
    }

    async execute(input) {
        const { nombre, email, password } = validarRegistro(input);

        const existe = await this.usuarioRepository.existsByEmail(email);
        if (existe) {
            throw new ConflictError('No fue posible crear la cuenta con esos datos.');
        }

        const passwordHash = await this.passwordHasher.hash(password);
        const usuario = await this.usuarioRepository.create({
            nombre,
            email,
            passwordHash
        });

        const token = this.tokenService.sign({ id: usuario.id });

        return { usuario, token };
    }
}

module.exports = RegistrarUsuarioUseCase;
