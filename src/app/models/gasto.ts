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
