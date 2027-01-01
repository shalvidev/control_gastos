import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { Usuario, AuthResponse } from '../models/usuario';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private http = inject(HttpClient);

    private apiUrl = `${environment.apiUrl}/auth`;

    private usuarioActual = new BehaviorSubject < Usuario | null > (null);

    usuario$ = this.usuarioActual.asObservable();

    // Registrar usuario
    registrar(datos: {
        nombre: string;
        email: string;
        password: string;
    }): Observable<AuthResponse> {

        return this.http.post < AuthResponse > (
            `${this.apiUrl}/register`,
            datos,
            { withCredentials: true }
        ).pipe(
            tap(respuesta => this.usuarioActual.next(respuesta.usuario))
        );
    }

    // Iniciar sesión
    iniciarSesion(datos: {
        email: string;
        password: string;
    }): Observable<AuthResponse> {

        return this.http.post < AuthResponse > (
            `${this.apiUrl}/login`,
            datos,
            { withCredentials: true }
        ).pipe(
            tap(respuesta => this.usuarioActual.next(respuesta.usuario))
        );
    }

    // Cerrar sesión
    cerrarSesion(): Observable<{ mensaje: string }> {

        return this.http.post < { mensaje: string } > (
            `${this.apiUrl}/logout`,
            {},
            { withCredentials: true }
        ).pipe(
            tap(() => this.usuarioActual.next(null))
        );
    }

    // Consultar sesión actual
    obtenerSesion(): Observable<{ usuario: Usuario }> {

        return this.http.get < { usuario: Usuario } > (
            `${this.apiUrl}/me`,
            { withCredentials: true }
        ).pipe(
            tap(respuesta => this.usuarioActual.next(respuesta.usuario))
        );
    }

    // Actualizar nombre del perfil
    actualizarPerfil(nombre: string): Observable<AuthResponse> {
        return this.http.put<AuthResponse>(
            `${this.apiUrl}/profile`,
            { nombre },
            { withCredentials: true }
        ).pipe(
            tap(respuesta => this.usuarioActual.next(respuesta.usuario))
        );
    }

    // Cambiar contraseña con sesión activa
    cambiarPassword(datos: {
        passwordActual: string;
        passwordNueva: string;
    }): Observable<{ mensaje: string }> {
        return this.http.put<{ mensaje: string }>(
            `${this.apiUrl}/password`,
            datos,
            { withCredentials: true }
        );
    }

    // Solicitar enlace de recuperación de contraseña
    solicitarRecuperacionPassword(email: string): Observable<{ mensaje: string }> {
        return this.http.post<{ mensaje: string }>(
            `${this.apiUrl}/forgot-password`,
            { email },
            { withCredentials: true }
        );
    }

    // Restablecer contraseña con token del correo
    restablecerPassword(datos: {
        token: string;
        passwordNueva: string;
    }): Observable<{ mensaje: string }> {
        return this.http.post<{ mensaje: string }>(
            `${this.apiUrl}/reset-password`,
            datos,
            { withCredentials: true }
        );
    }

    // Consultar usuario en memoria
    get usuario(): Usuario | null {
        return this.usuarioActual.value;
    }

    // Actualizar usuario en memoria
    establecerUsuario(usuario: Usuario | null): void {
        this.usuarioActual.next(usuario);
    }
}