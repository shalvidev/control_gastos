function crearAuthMiddleware(verificarSesionUseCase) {
    return async function verificarToken(req, res, next) {
        try {
            const usuario = await verificarSesionUseCase.execute(req.cookies?.token);
            req.user = usuario;
            next();
        } catch (error) {
            next(error);
        }
    };
}

module.exports = { crearAuthMiddleware };
