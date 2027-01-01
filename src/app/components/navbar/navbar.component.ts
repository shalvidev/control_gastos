import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type VistaDashboard = 'resumen' | 'registrar' | 'gastos' | 'reportes' | 'perfil';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  @Input() vistaActual: VistaDashboard = 'resumen';
  @Input() nombreUsuario = '';
  @Input() emailUsuario = '';
  @Input() totalRegistros = 0;
  @Input() cerrandoSesion = false;

  @Output() cambiarVista = new EventEmitter<VistaDashboard>();
  @Output() nuevoGasto = new EventEmitter<void>();
  @Output() cerrarSesion = new EventEmitter<void>();

  menuAbierto = false;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuAbierto = false;
  }

  toggleMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  cerrarMenu(): void {
    this.menuAbierto = false;
  }

  seleccionarVista(vista: VistaDashboard): void {
    this.menuAbierto = false;
    this.cambiarVista.emit(vista);
  }

  seleccionarNuevoGasto(): void {
    this.menuAbierto = false;
    this.nuevoGasto.emit();
  }

  solicitarCierreSesion(): void {
    this.cerrarSesion.emit();
  }
}
