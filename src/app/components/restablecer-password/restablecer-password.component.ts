import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-restablecer-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './restablecer-password.component.html',
  styleUrl: '../olvide-password/olvide-password.component.css'
})
export class RestablecerPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);

  token = '';
  passwordNueva = '';
  confirmarPassword = '';
  cargando = false;
  error = '';
  completado = false;

  ngOnInit(): void {
    this.token = (this.route.snapshot.queryParamMap.get('token') || '').trim();
    if (!this.token) {
      this.error = 'El enlace de recuperación no contiene un token válido.';
    }
  }

  restablecer(): void {
    this.error = '';

    if (!this.token) {
      this.error = 'El enlace de recuperación no es válido.';
      return;
    }

    if (this.passwordNueva.length < 8) {
      this.error = 'La nueva contraseña debe tener al menos 8 caracteres.';
      return;
    }

    if (this.passwordNueva !== this.confirmarPassword) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    this.cargando = true;
    this.authService.restablecerPassword({
      token: this.token,
      passwordNueva: this.passwordNueva
    }).subscribe({
      next: () => {
        this.cargando = false;
        this.completado = true;
        this.passwordNueva = '';
        this.confirmarPassword = '';
      },
      error: (error: any) => {
        this.cargando = false;
        this.error = error.error?.mensaje || 'No fue posible restablecer la contraseña.';
      }
    });
  }
}
