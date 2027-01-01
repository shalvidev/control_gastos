import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-olvide-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './olvide-password.component.html',
  styleUrl: './olvide-password.component.css'
})
export class OlvidePasswordComponent {
  private authService = inject(AuthService);

  email = '';
  cargando = false;
  error = '';
  mensajeExito = '';

  enviarSolicitud(): void {
    this.error = '';
    this.mensajeExito = '';

    const correo = this.email.trim();
    if (!correo) {
      this.error = 'Ingresa tu correo electrónico.';
      return;
    }

    this.cargando = true;
    this.authService.solicitarRecuperacionPassword(correo).subscribe({
      next: (respuesta) => {
        this.cargando = false;
        this.mensajeExito = respuesta.mensaje;
      },
      error: (error: any) => {
        this.cargando = false;
        this.error = error.error?.mensaje || 'No fue posible procesar tu solicitud.';
      }
    });
  }
}
