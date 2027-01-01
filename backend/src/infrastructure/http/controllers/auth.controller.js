const DURACION_SESION = 8 * 60 * 60 * 1000;

class AuthController {
    constructor({
        registrarUsuarioUseCase,
        iniciarSesionUseCase,
        actualizarPerfilUseCase,
        cambiarPasswordUseCase,
        solicitarRecuperacionPasswordUseCase,
        restablecerPasswordUseCase,
        esProduccion
    }) {
        this.registrarUsuarioUseCase = registrarUsuarioUseCase;
        this.iniciarSesionUseCase = iniciarSesionUseCase;
        this.actualizarPerfilUseCase = actualizarPerfilUseCase;
        this.cambiarPasswordUseCase = cambiarPasswordUseCase;
        this.solicitarRecuperacionPasswordUseCase = solicitarRecuperacionPasswordUseCase;
        this.restablecerPasswordUseCase = restablecerPasswordUseCase;

        this.opcionesCookieBase = {
            httpOnly: true,
            secure: esProduccion,
            sameSite: esProduccion ? 'none' : 'lax',
            path: '/'
        };

        this.opcionesCookie = {
            ...this.opcionesCookieBase,
            maxAge: DURACION_SESION
        };
    }

    register = async (req, res, next) => {
        try {
            const { usuario, token } = await this.registrarUsuarioUseCase.execute(req.body);
            res.cookie('token', token, this.opcionesCookie);

            return res.status(201).json({
                mensaje: 'Cuenta creada correctamente.',
                usuario
            });
        } catch (error) {
            next(error);
        }
    };

    login = async (req, res, next) => {
        try {
            const { usuario, token } = await this.iniciarSesionUseCase.execute(req.body);
            res.cookie('token', token, this.opcionesCookie);

            return res.json({
                mensaje: 'Inicio de sesión correcto.',
                usuario
            });
        } catch (error) {
            next(error);
        }
    };

    logout = (req, res) => {
        res.clearCookie('token', this.opcionesCookieBase);

        return res.json({
            mensaje: 'Sesión cerrada correctamente.'
        });
    };

    me = (req, res) => {
        return res.json({
            usuario: req.user
        });
    };

    actualizarPerfil = async (req, res, next) => {
        try {
            const usuario = await this.actualizarPerfilUseCase.execute({
                usuarioId: req.user.id,
                datos: req.body
            });
            return res.json({
                mensaje: 'Perfil actualizado correctamente.',
                usuario
            });
        } catch (error) {
            next(error);
        }
    };

    cambiarPassword = async (req, res, next) => {
        try {
            await this.cambiarPasswordUseCase.execute({
                usuarioId: req.user.id,
                datos: req.body
            });
            return res.json({
                mensaje: 'Contraseña actualizada correctamente.'
            });
        } catch (error) {
            next(error);
        }
    };

    solicitarRecuperacion = async (req, res, next) => {
        try {
            await this.solicitarRecuperacionPasswordUseCase.execute(req.body);
            return res.json({
                mensaje: 'Si el correo está registrado, enviaremos un enlace para restablecer tu contraseña.'
            });
        } catch (error) {
            next(error);
        }
    };

    restablecerPassword = async (req, res, next) => {
        try {
            await this.restablecerPasswordUseCase.execute(req.body);
            return res.json({
                mensaje: 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.'
            });
        } catch (error) {
            next(error);
        }
    };
}

module.exports = AuthController;
