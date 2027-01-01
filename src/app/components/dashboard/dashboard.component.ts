import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { Gasto } from '../../models/gasto';
import { Usuario } from '../../models/usuario';
import { GastoService } from '../../services/gasto.service';
import { AuthService } from '../../services/auth.service';

import { GastoFormComponent } from '../gasto-form/gasto-form.component';
import { GastoListComponent } from '../gasto-list/gasto-list.component';
import { NavbarComponent, VistaDashboard } from '../navbar/navbar.component';
import { ReportesComponent } from '../reportes/reportes.component';
import { PerfilComponent } from '../perfil/perfil.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    NavbarComponent,
    GastoFormComponent,
    GastoListComponent,
    ReportesComponent,
    PerfilComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  private gastoService = inject(GastoService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private timerExito?: ReturnType<typeof setTimeout>;

  @ViewChild(GastoFormComponent) gastoForm?: GastoFormComponent;

  gastos: Gasto[] = [];
  movimientosRecientes: Gasto[] = [];
  gastoEditar: Gasto | null = null;

  vistaActual: VistaDashboard = 'resumen';

  paginaActual = 1;
  limitePorPagina = 15;
  totalPaginas = 1;
  totalFiltrados = 0;
  busquedaActual = '';

  totalRegistros = 0;
  totalGastos = 0;

  nombreUsuario = '';
  emailUsuario = '';
  cerrandoSesion = false;
  guardandoGasto = false;
  cargandoGastos = false;
  mensajeError = '';
  mensajeExito = '';

  ngOnInit(): void {
    this.nombreUsuario = this.authService.usuario?.nombre || '';
    this.emailUsuario = this.authService.usuario?.email || '';
    this.cargarGastos();
  }

  seleccionarVista(vista: VistaDashboard): void {
    this.vistaActual = vista;
    this.mensajeError = '';

    if (vista === 'registrar' && !this.gastoEditar) {
      this.gastoForm?.resetear();
    } else if (vista !== 'registrar' && this.gastoEditar) {
      this.gastoEditar = null;
    }
  }

  nuevoGasto(): void {
    this.gastoEditar = null;
    this.gastoForm?.resetear();
    this.seleccionarVista('registrar');
  }

  cargarGastos(): void {
    this.cargandoGastos = true;

    this.gastoService.obtenerGastos({
      page: this.paginaActual,
      limit: this.limitePorPagina,
      q: this.busquedaActual
    }).subscribe({
      next: (respuesta) => {
        this.cargandoGastos = false;
        this.gastos = respuesta.items;
        this.paginaActual = respuesta.pagination.page;
        this.totalPaginas = respuesta.pagination.totalPages;
        this.totalFiltrados = respuesta.pagination.totalItems;
        this.totalRegistros = respuesta.resumen.totalRegistros;
        this.totalGastos = Number(respuesta.resumen.totalMonto);

        if (this.paginaActual === 1 && !this.busquedaActual) {
          this.movimientosRecientes = respuesta.items.slice(0, 4);
        }
      },
      error: (error: any) => {
        this.cargandoGastos = false;
        this.mensajeError = error.error?.mensaje || 'No fue posible cargar tus gastos.';
      }
    });
  }

  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina < 1 || nuevaPagina > this.totalPaginas || nuevaPagina === this.paginaActual) {
      return;
    }
    this.paginaActual = nuevaPagina;
    this.cargarGastos();
  }

  buscarGastos(termino: string): void {
    this.busquedaActual = termino;
    this.paginaActual = 1;
    this.cargarGastos();
  }

  guardarGasto(gasto: Gasto): void {
    this.mensajeError = '';
    this.guardandoGasto = true;

    if (gasto.id) {
      this.gastoService.actualizarGasto(gasto.id, gasto).subscribe({
        next: () => {
          this.guardandoGasto = false;
          this.gastoEditar = null;
          this.gastoForm?.resetear();
          this.mostrarExito('Gasto actualizado correctamente.');
          this.vistaActual = 'gastos';
          this.cargarGastos();
        },
        error: (error: any) => {
          this.guardandoGasto = false;
          this.mensajeError = error.error?.mensaje || 'No fue posible actualizar el gasto.';
        }
      });
    } else {
      this.gastoService.crearGasto(gasto).subscribe({
        next: () => {
          this.guardandoGasto = false;
          this.gastoForm?.resetear();
          this.mostrarExito('Gasto registrado correctamente.');
          this.busquedaActual = '';
          this.paginaActual = 1;
          this.vistaActual = 'gastos';
          this.cargarGastos();
        },
        error: (error: any) => {
          this.guardandoGasto = false;
          this.mensajeError = error.error?.mensaje || 'No fue posible guardar el gasto.';
        }
      });
    }
  }

  editarGasto(gasto: Gasto): void {
    this.mensajeError = '';
    this.gastoEditar = { ...gasto };
    this.vistaActual = 'registrar';
  }

  cancelarEdicion(): void {
    this.gastoEditar = null;
    this.vistaActual = 'gastos';
  }

  eliminarGasto(id: number): void {
    this.mensajeError = '';
    this.gastoService.eliminarGasto(id).subscribe({
      next: () => {
        if (this.gastoEditar?.id === id) {
          this.gastoEditar = null;
          this.gastoForm?.resetear();
        }
        if (this.gastos.length === 1 && this.paginaActual > 1) {
          this.paginaActual -= 1;
        }
        this.mostrarExito('Gasto eliminado correctamente.');
        this.cargarGastos();
      },
      error: (error: any) => {
        this.mensajeError = error.error?.mensaje || 'No fue posible eliminar el gasto.';
      }
    });
  }

  actualizarUsuarioLocal(usuario: Usuario): void {
    this.nombreUsuario = usuario.nombre || '';
    this.emailUsuario = usuario.email || '';
  }

  cerrarSesion(): void {
    this.mensajeError = '';
    this.cerrandoSesion = true;

    this.authService.cerrarSesion().subscribe({
      next: () => {
        this.cerrandoSesion = false;
        this.router.navigate(['/login']);
      },
      error: (error: any) => {
        this.cerrandoSesion = false;
        this.mensajeError = error.error?.mensaje || 'No fue posible cerrar la sesión.';
      }
    });
  }

  private mostrarExito(mensaje: string): void {
    this.mensajeExito = mensaje;
    if (this.timerExito) {
      clearTimeout(this.timerExito);
    }
    this.timerExito = setTimeout(() => {
      this.mensajeExito = '';
    }, 3500);
  }
}
