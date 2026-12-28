const DURACION_SESION = 8 * 60 * 60 * 1000;

class AuthController {
    constructor({
        registrarUsuarioUseCase,
        iniciarSesionUseCase,
        esProduccion
    }) {
        this.registrarUsuarioUseCase = registrarUsuarioUseCase;
        this.iniciarSesionUseCase = iniciarSesionUseCase;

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
}

module.exports = AuthController;
