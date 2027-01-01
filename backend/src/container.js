const MySqlUsuarioRepository = require('./infrastructure/adapters/persistence/mysql-usuario.repository');
const MySqlPasswordResetTokenRepository = require('./infrastructure/adapters/persistence/mysql-password-reset-token.repository');
const MySqlGastoRepository = require('./infrastructure/adapters/persistence/mysql-gasto.repository');
const PdfkitReportGenerator = require('./infrastructure/adapters/pdf/pdfkit-report-generator');
const NodemailerEmailService = require('./infrastructure/adapters/email/nodemailer-email.service');
const BcryptPasswordHasher = require('./infrastructure/adapters/security/bcrypt-password-hasher');
const JwtTokenService = require('./infrastructure/adapters/security/jwt-token.service');

const RegistrarUsuarioUseCase = require('./application/use-cases/auth/registrar-usuario.use-case');
const IniciarSesionUseCase = require('./application/use-cases/auth/iniciar-sesion.use-case');
const VerificarSesionUseCase = require('./application/use-cases/auth/verificar-sesion.use-case');
const ActualizarPerfilUseCase = require('./application/use-cases/auth/actualizar-perfil.use-case');
const CambiarPasswordUseCase = require('./application/use-cases/auth/cambiar-password.use-case');
const SolicitarRecuperacionPasswordUseCase = require('./application/use-cases/auth/solicitar-recuperacion-password.use-case');
const RestablecerPasswordUseCase = require('./application/use-cases/auth/restablecer-password.use-case');
const ListarGastosUseCase = require('./application/use-cases/gastos/listar-gastos.use-case');
const CrearGastoUseCase = require('./application/use-cases/gastos/crear-gasto.use-case');
const ActualizarGastoUseCase = require('./application/use-cases/gastos/actualizar-gasto.use-case');
const EliminarGastoUseCase = require('./application/use-cases/gastos/eliminar-gasto.use-case');
const ObtenerReporteGastosUseCase = require('./application/use-cases/gastos/obtener-reporte-gastos.use-case');
const GenerarReportePdfUseCase = require('./application/use-cases/gastos/generar-reporte-pdf.use-case');

const AuthController = require('./infrastructure/http/controllers/auth.controller');
const GastosController = require('./infrastructure/http/controllers/gastos.controller');
const { crearAuthMiddleware } = require('./infrastructure/http/middlewares/auth.middleware');
const { crearAuthRoutes } = require('./infrastructure/http/routes/auth.routes');
const { crearGastosRoutes } = require('./infrastructure/http/routes/gastos.routes');
const { crearApp } = require('./infrastructure/http/app');

function crearAplicacionHexagonal({ config, pool }) {
    // Adaptadores secundarios
    const usuarioRepository = new MySqlUsuarioRepository(pool);
    const passwordResetTokenRepository = new MySqlPasswordResetTokenRepository(pool);
    const gastoRepository = new MySqlGastoRepository(pool);
    const passwordHasher = new BcryptPasswordHasher();
    const tokenService = new JwtTokenService({ secret: config.jwtSecret });
    const reportGenerator = new PdfkitReportGenerator();
    const emailService = new NodemailerEmailService({
        smtp: config.smtp,
        esProduccion: config.esProduccion
    });

    // Casos de uso
    const registrarUsuarioUseCase = new RegistrarUsuarioUseCase({
        usuarioRepository,
        passwordHasher,
        tokenService
    });
    const iniciarSesionUseCase = new IniciarSesionUseCase({
        usuarioRepository,
        passwordHasher,
        tokenService
    });
    const verificarSesionUseCase = new VerificarSesionUseCase({
        usuarioRepository,
        tokenService
    });
    const actualizarPerfilUseCase = new ActualizarPerfilUseCase({ usuarioRepository });
    const cambiarPasswordUseCase = new CambiarPasswordUseCase({
        usuarioRepository,
        passwordHasher,
        passwordResetTokenRepository
    });
    const solicitarRecuperacionPasswordUseCase = new SolicitarRecuperacionPasswordUseCase({
        usuarioRepository,
        passwordResetTokenRepository,
        emailService,
        appUrl: config.appUrl,
        resetTokenExpiresMin: config.resetTokenExpiresMin
    });
    const restablecerPasswordUseCase = new RestablecerPasswordUseCase({
        usuarioRepository,
        passwordResetTokenRepository,
        passwordHasher
    });

    const listarGastosUseCase = new ListarGastosUseCase({ gastoRepository });
    const crearGastoUseCase = new CrearGastoUseCase({ gastoRepository });
    const actualizarGastoUseCase = new ActualizarGastoUseCase({ gastoRepository });
    const eliminarGastoUseCase = new EliminarGastoUseCase({ gastoRepository });
    const obtenerReporteGastosUseCase = new ObtenerReporteGastosUseCase({ gastoRepository });
    const generarReportePdfUseCase = new GenerarReportePdfUseCase({
        obtenerReporteGastosUseCase,
        reportGenerator
    });

    // Adaptadores primarios (HTTP)
    const verificarToken = crearAuthMiddleware(verificarSesionUseCase);

    const authController = new AuthController({
        registrarUsuarioUseCase,
        iniciarSesionUseCase,
        actualizarPerfilUseCase,
        cambiarPasswordUseCase,
        solicitarRecuperacionPasswordUseCase,
        restablecerPasswordUseCase,
        esProduccion: config.esProduccion
    });

    const gastosController = new GastosController({
        listarGastosUseCase,
        crearGastoUseCase,
        actualizarGastoUseCase,
        eliminarGastoUseCase,
        obtenerReporteGastosUseCase,
        generarReportePdfUseCase
    });

    const authRouter = crearAuthRoutes({ authController, verificarToken });
    const gastosRouter = crearGastosRoutes({ gastosController, verificarToken });

    return crearApp({ config, authRouter, gastosRouter });
}

module.exports = { crearAplicacionHexagonal };
