const { ValidationError } = require('../errors/domain.error');

const MAX_PRODUCTO_LEN = 150;
const MAX_DESCRIPCION_LEN = 1000;
const MAX_PRECIO = 9999999999.99;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 100;
const TIPOS_REPORTE = new Set(['semanal', 'quincenal', 'mensual', 'personalizado']);
const MAX_DIAS_REPORTE = 366;
const REGEX_FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function validarIdGasto(rawId) {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
        throw new ValidationError('ID inválido.');
    }
    return id;
}

function validarDatosGasto({ producto, precio, descripcion } = {}) {
    if (typeof producto !== 'string') {
        throw new ValidationError('El producto es obligatorio.');
    }

    const productoLimpio = producto.trim();
    if (!productoLimpio || productoLimpio.length > MAX_PRODUCTO_LEN) {
        throw new ValidationError(
            `El producto es obligatorio y no debe superar ${MAX_PRODUCTO_LEN} caracteres.`
        );
    }

    const precioEsValidoTipo =
        typeof precio === 'number' ||
        (typeof precio === 'string' && precio.trim() !== '');
    const precioNumero = precioEsValidoTipo ? Number(precio) : NaN;

    if (!Number.isFinite(precioNumero) || precioNumero <= 0 || precioNumero > MAX_PRECIO) {
        throw new ValidationError(
            `El precio debe ser mayor a 0 y no superar ${MAX_PRECIO}.`
        );
    }

    if (descripcion !== undefined && descripcion !== null && typeof descripcion !== 'string') {
        throw new ValidationError('La descripción debe ser un texto válido.');
    }

    const descripcionLimpia = typeof descripcion === 'string' ? descripcion.trim() : '';
    if (descripcionLimpia.length > MAX_DESCRIPCION_LEN) {
        throw new ValidationError(
            `La descripción no debe superar ${MAX_DESCRIPCION_LEN} caracteres.`
        );
    }

    return {
        producto: productoLimpio,
        precio: Math.round(precioNumero * 100) / 100,
        descripcion: descripcionLimpia || null
    };
}

function validarParametrosPaginacion({ page, limit, q } = {}) {
    let pagina = DEFAULT_PAGE;
    if (page !== undefined && page !== null && String(page).trim() !== '') {
        const parsedPage = Number(page);
        if (!Number.isInteger(parsedPage) || parsedPage < 1) {
            throw new ValidationError('El número de página debe ser un entero mayor o igual a 1.');
        }
        pagina = parsedPage;
    }

    let limite = DEFAULT_LIMIT;
    if (limit !== undefined && limit !== null && String(limit).trim() !== '') {
        const parsedLimit = Number(limit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
            throw new ValidationError(`El límite por página debe estar entre 1 y ${MAX_LIMIT}.`);
        }
        limite = parsedLimit;
    }

    let busqueda = '';
    if (q !== undefined && q !== null) {
        if (typeof q !== 'string') {
            throw new ValidationError('El término de búsqueda debe ser un texto.');
        }
        busqueda = q.trim();
        if (busqueda.length > MAX_PRODUCTO_LEN) {
            throw new ValidationError(`La búsqueda no debe superar ${MAX_PRODUCTO_LEN} caracteres.`);
        }
    }

    return {
        page: pagina,
        limit: limite,
        offset: (pagina - 1) * limite,
        q: busqueda
    };
}

function parsearFechaIso(valor, nombreCampo) {
    if (typeof valor !== 'string') {
        throw new ValidationError(`La fecha "${nombreCampo}" es obligatoria (formato YYYY-MM-DD).`);
    }

    const limpia = valor.trim();
    const match = REGEX_FECHA_ISO.exec(limpia);
    if (!match) {
        throw new ValidationError(`La fecha "${nombreCampo}" debe tener formato YYYY-MM-DD.`);
    }

    const anio = Number(match[1]);
    const mes = Number(match[2]);
    const dia = Number(match[3]);
    const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));

    if (
        fechaUtc.getUTCFullYear() !== anio ||
        fechaUtc.getUTCMonth() !== mes - 1 ||
        fechaUtc.getUTCDate() !== dia
    ) {
        throw new ValidationError(`La fecha "${nombreCampo}" no es una fecha válida.`);
    }

    return { texto: limpia, utcMs: fechaUtc.getTime() };
}

function validarParametrosReporte({ tipo, fechaInicio, fechaFin } = {}) {
    const tipoLimpio = typeof tipo === 'string' ? tipo.trim().toLowerCase() : '';
    if (!TIPOS_REPORTE.has(tipoLimpio)) {
        throw new ValidationError('El tipo de reporte debe ser: semanal, quincenal o mensual.');
    }

    const inicio = parsearFechaIso(fechaInicio, 'fechaInicio');
    const fin = parsearFechaIso(fechaFin, 'fechaFin');

    if (inicio.utcMs > fin.utcMs) {
        throw new ValidationError('La fecha de inicio no puede ser posterior a la fecha de fin.');
    }

    const diasDiferencia = Math.round((fin.utcMs - inicio.utcMs) / 86400000) + 1;
    if (diasDiferencia > MAX_DIAS_REPORTE) {
        throw new ValidationError(`El rango del reporte no debe superar ${MAX_DIAS_REPORTE} días.`);
    }

    return {
        tipo: tipoLimpio,
        fechaInicio: inicio.texto,
        fechaFin: fin.texto
    };
}

module.exports = {
    MAX_PRODUCTO_LEN,
    MAX_DESCRIPCION_LEN,
    MAX_PRECIO,
    DEFAULT_PAGE,
    DEFAULT_LIMIT,
    MAX_LIMIT,
    TIPOS_REPORTE,
    MAX_DIAS_REPORTE,
    validarIdGasto,
    validarDatosGasto,
    validarParametrosPaginacion,
    validarParametrosReporte
};
