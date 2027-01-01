export interface Gasto {
    id?: number;
    producto: string;
    precio: number;
    descripcion: string;
    fecha_registro?: string;
    fecha_actualizacion?: string;
}

export interface PaginacionGastos {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
}

export interface ResumenGastos {
    totalRegistros: number;
    totalMonto: number;
}

export interface GastosPaginadosResponse {
    items: Gasto[];
    pagination: PaginacionGastos;
    resumen: ResumenGastos;
}

export type TipoPeriodoReporte = 'semanal' | 'quincenal' | 'mensual' | 'personalizado';

export interface ResumenReporteGastos {
    totalRegistros: number;
    totalMonto: number;
    promedioMonto: number;
}

export interface ReporteGastosResponse {
    tipo: TipoPeriodoReporte;
    tipoLabel: string;
    fechaInicio: string;
    fechaFin: string;
    etiquetaPeriodo: string;
    resumen: ResumenReporteGastos;
    items: Gasto[];
}
