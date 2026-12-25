import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { Gasto } from '../../models/gasto';

@Component({
  selector: 'app-gasto-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gasto-list.component.html',
  styleUrl: './gasto-list.component.css'
})
export class GastoListComponent implements OnInit, OnChanges, OnDestroy {

  @Input() gastos: Gasto[] = [];
  @Input() paginaActual = 1;
  @Input() totalPaginas = 1;
  @Input() totalItems = 0;
  @Input() limite = 15;
  @Input() cargando = false;
  @Input() busquedaInicial = '';

  @Output() editar = new EventEmitter<Gasto>();
  @Output() eliminar = new EventEmitter<number>();
  @Output() cambiarPagina = new EventEmitter<number>();
  @Output() buscar = new EventEmitter<string>();

  busqueda = '';
  confirmandoId: number | null = null;

  private busqueda$ = new Subject<string>();
  private sub?: Subscription;

  ngOnInit(): void {
    this.busqueda = this.busquedaInicial;
    this.sub = this.busqueda$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(termino => {
        this.confirmandoId = null;
        this.buscar.emit(termino.trim());
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['busquedaInicial'] && !changes['busquedaInicial'].firstChange) {
      this.busqueda = this.busquedaInicial;
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  onBusquedaChange(valor: string): void {
    this.busqueda$.next(valor);
  }

  get inicioRango(): number {
    if (this.totalItems === 0) return 0;
    return (this.paginaActual - 1) * this.limite + 1;
  }

  get finRango(): number {
    return Math.min(this.paginaActual * this.limite, this.totalItems);
  }

  irAPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual || this.cargando) {
      return;
    }
    this.confirmandoId = null;
    this.cambiarPagina.emit(pagina);
  }

  editarGasto(gasto: Gasto): void {
    this.confirmandoId = null;
    this.editar.emit(gasto);
  }

  solicitarConfirmacion(id: number | undefined): void {
    if (id === undefined) return;
    this.confirmandoId = id;
  }

  cancelarConfirmacion(): void {
    this.confirmandoId = null;
  }

  confirmarEliminacion(id: number | undefined): void {
    if (id === undefined) return;
    this.confirmandoId = null;
    this.eliminar.emit(id);
  }
}
