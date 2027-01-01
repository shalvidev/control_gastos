import { Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Usuario } from '../../models/usuario';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css'
})
export class PerfilComponent implements OnInit {
  private authService = inject(AuthService);

  @Output() perfilActualizado = new EventEmitter<Usuario>();

  nombre = '';
  email = '';
  fechaRegistro = '';

  guardandoNombre = false;
  errorNombre = '';
  exitoNombre = '';

  passwordActual = '';
  passwordNueva = '';
  confirmarPassword = '';
  guardandoPassword = false;
  errorPassword = '';
  exitoPassword = '';

  ngOnInit(): void {
    const usuario = this.authService.usuario;
    if (usuario) {
      this.nombre = usuario.nombre || '';
      this.email = usuario.email || '';
      this.fechaRegistro = usuario.fecha_registro || '';
    }
  }

  guardarNombre(): void {
    this.errorNombre = '';
    this.exitoNombre = '';

    const nombreLimpio = this.nombre.trim();
    if (!nombreLimpio) {
      this.errorNombre = 'El nombre es obligatorio.';
      return;
    }

    this.guardandoNombre = true;
    this.authService.actualizarPerfil(nombreLimpio).subscribe({
      next: (respuesta) => {
        this.guardandoNombre = false;
        this.nombre = respuesta.usuario.nombre;
        this.exitoNombre = 'Nombre actualizado correctamente.';
        this.perfilActualizado.emit(respuesta.usuario);
      },
      error: (error: any) => {
        this.guardandoNombre = false;
        this.errorNombre = error.error?.mensaje || 'No fue posible actualizar tu nombre.';
      }
    });
  }

  cambiarPassword(): void {
    this.errorPassword = '';
    this.exitoPassword = '';

    if (!this.passwordActual) {
      this.errorPassword = 'Ingresa tu contraseña actual.';
      return;
    }

    if (this.passwordNueva.length < 8) {
      this.errorPassword = 'La nueva contraseña debe tener al menos 8 caracteres.';
      return;
    }

    if (this.passwordNueva !== this.confirmarPassword) {
      this.errorPassword = 'La confirmación de la nueva contraseña no coincide.';
      return;
    }

    this.guardandoPassword = true;
    this.authService.cambiarPassword({
      passwordActual: this.passwordActual,
      passwordNueva: this.passwordNueva
    }).subscribe({
      next: (respuesta) => {
        this.guardandoPassword = false;
        this.passwordActual = '';
        this.passwordNueva = '';
        this.confirmarPassword = '';
        this.exitoPassword = respuesta.mensaje || 'Contraseña actualizada correctamente.';
      },
      error: (error: any) => {
        this.guardandoPassword = false;
        this.errorPassword = error.error?.mensaje || 'No fue posible actualizar la contraseña.';
      }
    });
  }
}
