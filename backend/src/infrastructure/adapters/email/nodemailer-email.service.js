const nodemailer = require('nodemailer');
const EmailServicePort = require('../../../domain/ports/email-service.port');

function escaparHtml(texto) {
    return String(texto || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

class NodemailerEmailService extends EmailServicePort {
    constructor({ smtp, esProduccion }) {
        super();
        this.smtp = smtp || {};
        this.esProduccion = Boolean(esProduccion);
        this.transporter = null;

        if (this.estaConfigurado()) {
            this.transporter = nodemailer.createTransport({
                host: this.smtp.host,
                port: this.smtp.port,
                secure: this.smtp.secure,
                auth: {
                    user: this.smtp.user,
                    pass: this.smtp.pass
                }
            });
        }
    }

    estaConfigurado() {
        return Boolean(
            this.smtp.host &&
            this.smtp.port &&
            this.smtp.user &&
            this.smtp.pass &&
            this.smtp.from
        );
    }

    async enviarCorreoRecuperacion({ email, nombre, enlace, expiraMinutos }) {
        const nombreSeguro = escaparHtml(nombre || 'Usuario');
        const enlaceSeguro = escaparHtml(enlace);

        if (!this.transporter) {
            if (this.esProduccion) {
                throw new Error(
                    'SMTP no está configurado. Define SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM en .env.'
                );
            }
            console.warn(
                `[DEV EMAIL] SMTP no configurado. Enlace de recuperación para ${email} (expira en ${expiraMinutos} min): ${enlace}`
            );
            return;
        }

        const asunto = 'Restablece tu contraseña — Control de Gastos';
        const texto = [
            `Hola ${nombre || 'Usuario'},`,
            '',
            'Recibimos una solicitud para restablecer la contraseña de tu cuenta en Control de Gastos.',
            `Abre el siguiente enlace (válido por ${expiraMinutos} minutos):`,
            enlace,
            '',
            'Si no realizaste esta solicitud, puedes ignorar este correo de forma segura.'
        ].join('\n');

        const html = `
            <div style="font-family: Arial, Helvetica, sans-serif; color: #1e293b; max-width: 560px; margin: 0 auto; padding: 24px;">
                <div style="background: #2563eb; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
                    <h1 style="margin: 0; font-size: 20px;">Control de Gastos</h1>
                </div>
                <div style="border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px; padding: 24px; background: #ffffff;">
                    <p style="margin-top: 0;">Hola <strong>${nombreSeguro}</strong>,</p>
                    <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el botón de abajo para crear una nueva contraseña:</p>
                    <p style="text-align: center; margin: 28px 0;">
                        <a href="${enlaceSeguro}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px;">
                            Restablecer contraseña
                        </a>
                    </p>
                    <p style="font-size: 13px; color: #64748b;">Este enlace expirará en <strong>${expiraMinutos} minutos</strong> y solo puede usarse una vez.</p>
                    <p style="font-size: 12px; color: #94a3b8; word-break: break-all;">Si el botón no funciona, copia y pega este enlace en tu navegador:<br>${enlaceSeguro}</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
                    <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">Si no solicitaste este cambio, puedes ignorar este mensaje. Tu contraseña actual seguirá sin cambios.</p>
                </div>
            </div>
        `;

        await this.transporter.sendMail({
            from: this.smtp.from,
            to: email,
            subject: asunto,
            text: texto,
            html
        });
    }
}

module.exports = NodemailerEmailService;
