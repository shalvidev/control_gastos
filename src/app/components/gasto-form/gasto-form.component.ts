import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Gasto } from '../../models/gasto';

@Component({
  selector: 'app-gasto-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gasto-form.component.html',
  styleUrl: './gasto-form.component.css'
})
export class GastoFormComponent implements OnChanges {

  @Input() gastoEditar: Gasto | null = null;
  @Input() guardando = false;

  @Output() guardar = new EventEmitter<Gasto>();
  @Output() cancelar = new EventEmitter<void>();

  gasto: Gasto = this.limpiarFormulario();
  error = '';

  ngOnChanges(): void {
    this.error = '';
    if (this.gastoEditar) {
      this.gasto = { ...this.gastoEditar };
    } else {
      this.gasto = this.limpiarFormulario();
    }
  }

  limpiarFormulario(): Gasto {
    return {
      producto: '',
      precio: 0,
      descripcion: ''
    };
  }

  resetear(): void {
    this.error = '';
    this.gasto = this.limpiarFormulario();
  }

  cancelarEdicion(): void {
    this.resetear();
    this.cancelar.emit();
  }

  guardarGasto(): void {
    this.error = '';

    const producto = (this.gasto.producto || '').trim();
    const precio = Number(this.gasto.precio);
    const descripcion = (this.gasto.descripcion || '').trim();

    if (!producto || producto.length > 150) {
      this.error = 'Ingresa un producto válido (máximo 150 caracteres).';
      return;
    }

    if (!Number.isFinite(precio) || precio <= 0 || precio > 9999999999.99) {
      this.error = 'Ingresa un precio válido mayor a 0.';
      return;
    }

    if (descripcion.length > 1000) {
      this.error = 'La descripción no debe superar los 1000 caracteres.';
      return;
    }

    this.guardar.emit({
      ...this.gasto,
      producto,
      precio: Math.round(precio * 100) / 100,
      descripcion
    });
  }
}
