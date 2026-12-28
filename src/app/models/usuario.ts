export interface Usuario {
    id: number;
    nombre: string;
    email: string;
    fecha_registro?: string;
}

export interface AuthResponse {
    mensaje: string;
    usuario: Usuario;
}