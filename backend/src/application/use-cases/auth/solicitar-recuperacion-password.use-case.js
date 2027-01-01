const crypto = require('node:crypto');
const { validarSolicitudRecuperacion } = require('../../../domain/entities/usuario.entity');

function hashearToken(tokenPlano) {
    return crypto.createHash('sha256').update(tokenPlano).digest('hex');
}

class SolicitarRecuperacionPasswordUseCase {
    constructor({
        usuarioRepository,
        passwordResetTokenRepository,
        emailService,
        appUrl,
        resetTokenExpiresMin = 30
    }) {
        this.usuarioRepository = usuarioRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailService = emailService;
        this.appUrl = (appUrl || 'http://localhost:4200').replace(/\/+$/, '');
        this.resetTokenExpiresMin = resetTokenExpiresMin;
    }

    async execute(datos) {
        const { email } = validarSolicitudRecuperacion(datos);

        const usuario = await this.usuarioRepository.findByEmail(email);
        if (!usuario) {
            // Respuesta silenciosa para evitar enumeración de correos registrados.
            return { enviado: false };
        }

        const tokenPlano = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashearToken(tokenPlano);
        const expiraEn = new Date(Date.now() + this.resetTokenExpiresMin * 60 * 1000);

        await this.passwordResetTokenRepository.invalidateActiveByUsuarioId(usuario.id);
        await this.passwordResetTokenRepository.create({
            usuarioId: usuario.id,
            tokenHash,
            expiraEn
        });

        const enlace = `${this.appUrl}/restablecer-password?token=${encodeURIComponent(tokenPlano)}`;

        try {
            await this.emailService.enviarCorreoRecuperacion({
                email: usuario.email,
                nombre: usuario.nombre,
                enlace,
                expiraMinutos: this.resetTokenExpiresMin
            });
            return { enviado: true };
        } catch (error) {
            // Invalidamos el token si el correo no se pudo enviar y evitamos filtrar el error al cliente.
            await this.passwordResetTokenRepository.invalidateActiveByUsuarioId(usuario.id);
            console.error('Error al enviar correo de recuperación:', error.message || error);
            return { enviado: false };
        }
    }
}

module.exports = SolicitarRecuperacionPasswordUseCase;
