import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import {
  Gasto,
  ReporteGastosResponse,
  TipoPeriodoReporte
} from '../../models/gasto';
import { GastoService } from '../../services/gasto.service';

const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const MESES_CORTOS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
];

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.css'
})
export class ReportesComponent implements OnInit {
  private gastoService = inject(GastoService);

  tipoPeriodo: TipoPeriodoReporte = 'mensual';
  fechaSemanal = '';
  mesSeleccionado = '';
  numeroQuincena: 1 | 2 = 1;
  fechaDesde = '';
  fechaHasta = '';

  fechaInicio = '';
  fechaFin = '';
  etiquetaRango = '';

  reporte: ReporteGastosResponse | null = null;
  cargando = false;
  descargandoPdf = false;
  mensajeError = '';

  ngOnInit(): void {
    this.irAlPeriodoActual();
  }

  get gastos(): Gasto[] {
    return this.reporte?.items ?? [];
  }

  get totalMonto(): number {
    return this.reporte?.resumen.totalMonto ?? 0;
  }

  get totalRegistros(): number {
    return this.reporte?.resumen.totalRegistros ?? 0;
  }

  get promedioMonto(): number {
    return this.reporte?.resumen.promedioMonto ?? 0;
  }

  cambiarTipoPeriodo(tipo: TipoPeriodoReporte): void {
    if (this.tipoPeriodo === tipo) return;
    this.tipoPeriodo = tipo;
    this.recalcularRangoYCargar();
  }

  irAlPeriodoActual(): void {
    const hoy = new Date();
    this.fechaSemanal = this.formatearIso(hoy);
    this.mesSeleccionado = this.formatearMesIso(hoy);
    this.numeroQuincena = hoy.getDate() <= 15 ? 1 : 2;
    const hace30Dias = new Date(hoy);
    hace30Dias.setDate(hoy.getDate() - 29);
    this.fechaDesde = this.formatearIso(hace30Dias);
    this.fechaHasta = this.formatearIso(hoy);
    this.recalcularRangoYCargar();
  }

  onRangoPersonalizadoChange(): void {
    if (this.tipoPeriodo !== 'personalizado') return;
    this.recalcularRangoYCargar();
  }

  onFechaSemanalChange(valor: string): void {
    if (!valor) return;
    this.fechaSemanal = valor;
    this.recalcularRangoYCargar();
  }

  onMesChange(valor: string): void {
    if (!valor) return;
    this.mesSeleccionado = valor;
    this.recalcularRangoYCargar();
  }

  cambiarQuincena(quincena: 1 | 2): void {
    if (this.numeroQuincena === quincena) return;
    this.numeroQuincena = quincena;
    this.recalcularRangoYCargar();
  }

  moverPeriodo(direccion: -1 | 1): void {
    if (this.tipoPeriodo === 'semanal') {
      const base = this.parsearIsoLocal(this.fechaSemanal);
      base.setDate(base.getDate() + direccion * 7);
      this.fechaSemanal = this.formatearIso(base);
    } else if (this.tipoPeriodo === 'quincenal') {
      const [anio, mes] = this.obtenerAnioMes(this.mesSeleccionado);
      if (direccion === 1) {
        if (this.numeroQuincena === 1) {
          this.numeroQuincena = 2;
        } else {
          const sig = new Date(anio, mes, 1);
          this.mesSeleccionado = this.formatearMesIso(sig);
          this.numeroQuincena = 1;
        }
      } else {
        if (this.numeroQuincena === 2) {
          this.numeroQuincena = 1;
        } else {
          const ant = new Date(anio, mes - 2, 1);
          this.mesSeleccionado = this.formatearMesIso(ant);
          this.numeroQuincena = 2;
        }
      }
    } else {
      const [anio, mes] = this.obtenerAnioMes(this.mesSeleccionado);
      const fecha = new Date(anio, mes - 1 + direccion, 1);
      this.mesSeleccionado = this.formatearMesIso(fecha);
    }

    this.recalcularRangoYCargar();
  }

  cargarReporte(): void {
    if (!this.fechaInicio || !this.fechaFin) return;
    this.cargando = true;
    this.mensajeError = '';

    this.gastoService.obtenerReporteGastos({
      tipo: this.tipoPeriodo,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin
    }).subscribe({
      next: (respuesta) => {
        this.cargando = false;
        this.reporte = respuesta;
      },
      error: (error: HttpErrorResponse) => {
        this.cargando = false;
        this.mensajeError = error.error?.mensaje || 'No fue posible cargar el reporte de gastos.';
      }
    });
  }

  descargarPdf(): void {
    if (this.descargandoPdf || !this.fechaInicio || !this.fechaFin) return;
    this.descargandoPdf = true;
    this.mensajeError = '';

    this.gastoService.descargarReportePdf({
      tipo: this.tipoPeriodo,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin
    }).subscribe({
      next: (response) => {
        this.descargandoPdf = false;
        const blob = response.body;
        if (!blob) {
          this.mensajeError = 'El servidor devolvió un archivo PDF vacío.';
          return;
        }

        const nombreRespaldo = `reporte-gastos-${this.tipoPeriodo}-${this.fechaInicio}-a-${this.fechaFin}.pdf`;
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        const nombreArchivo = match?.[1] || nombreRespaldo;

        const url = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombreArchivo;
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      },
      error: async (error: HttpErrorResponse) => {
        this.descargandoPdf = false;
        if (error.error instanceof Blob) {
          try {
            const texto = await error.error.text();
            const json = JSON.parse(texto);
            this.mensajeError = json?.mensaje || 'No fue posible generar el reporte PDF.';
            return;
          } catch {
            // Usar mensaje genérico si el cuerpo no es JSON
          }
        }
        this.mensajeError = error.error?.mensaje || 'No fue posible generar el reporte PDF.';
      }
    });
  }

  formatearFechaRegistro(valor?: string): string {
    if (!valor) return '-';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor.trim());
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`;
    }
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return '-';
    return `${String(fecha.getDate()).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}/${fecha.getFullYear()}`;
  }

  private recalcularRangoYCargar(): void {
    this.mensajeError = '';
    if (this.tipoPeriodo === 'semanal') {
      const ref = this.parsearIsoLocal(this.fechaSemanal);
      const diaSemana = ref.getDay();
      const ajusteLunes = diaSemana === 0 ? -6 : 1 - diaSemana;

      const lunes = new Date(ref);
      lunes.setDate(ref.getDate() + ajusteLunes);

      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);

      this.fechaInicio = this.formatearIso(lunes);
      this.fechaFin = this.formatearIso(domingo);
      this.etiquetaRango = `${this.formatearFechaLegible(lunes)} – ${this.formatearFechaLegible(domingo)}`;
    } else if (this.tipoPeriodo === 'quincenal') {
      const [anio, mes] = this.obtenerAnioMes(this.mesSeleccionado);
      const ultimoDia = new Date(anio, mes, 0).getDate();
      const diaInicio = this.numeroQuincena === 1 ? 1 : 16;
      const diaFin = this.numeroQuincena === 1 ? 15 : ultimoDia;

      const inicio = new Date(anio, mes - 1, diaInicio);
      const fin = new Date(anio, mes - 1, diaFin);

      this.fechaInicio = this.formatearIso(inicio);
      this.fechaFin = this.formatearIso(fin);
      const labelQ = this.numeroQuincena === 1 ? '1ra quincena' : '2da quincena';
      this.etiquetaRango = `${labelQ} de ${MESES_LARGOS[mes - 1]} ${anio} (${diaInicio}–${diaFin})`;
    } else if (this.tipoPeriodo === 'mensual') {
      const [anio, mes] = this.obtenerAnioMes(this.mesSeleccionado);
      const ultimoDia = new Date(anio, mes, 0).getDate();

      const inicio = new Date(anio, mes - 1, 1);
      const fin = new Date(anio, mes - 1, ultimoDia);

      this.fechaInicio = this.formatearIso(inicio);
      this.fechaFin = this.formatearIso(fin);
      this.etiquetaRango = `${MESES_LARGOS[mes - 1]} ${anio}`;
    } else {
      if (!this.fechaDesde || !this.fechaHasta) {
        this.fechaInicio = '';
        this.fechaFin = '';
        this.etiquetaRango = 'Selecciona las fechas Desde y Hasta';
        return;
      }

      const inicio = this.parsearIsoLocal(this.fechaDesde);
      const fin = this.parsearIsoLocal(this.fechaHasta);
      if (inicio.getTime() > fin.getTime()) {
        this.fechaInicio = '';
        this.fechaFin = '';
        this.reporte = null;
        this.mensajeError = 'La fecha "Desde" no puede ser posterior a "Hasta".';
        this.etiquetaRango = 'Rango inválido';
        return;
      }

      const dias = Math.round((fin.getTime() - inicio.getTime()) / 86400000) + 1;
      if (dias > 366) {
        this.fechaInicio = '';
        this.fechaFin = '';
        this.reporte = null;
        this.mensajeError = 'El rango personalizado no debe superar 366 días.';
        this.etiquetaRango = 'Rango inválido';
        return;
      }

      this.fechaInicio = this.fechaDesde;
      this.fechaFin = this.fechaHasta;
      this.etiquetaRango = `${this.formatearFechaLegible(inicio)} – ${this.formatearFechaLegible(fin)}`;
    }

    this.cargarReporte();
  }

  private obtenerAnioMes(mesIso: string): [number, number] {
    const match = /^(\d{4})-(\d{2})$/.exec(mesIso || '');
    if (match) {
      return [Number(match[1]), Number(match[2])];
    }
    const hoy = new Date();
    return [hoy.getFullYear(), hoy.getMonth() + 1];
  }

  private parsearIsoLocal(valor: string): Date {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor || '');
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    return new Date();
  }

  private formatearIso(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private formatearMesIso(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${anio}-${mes}`;
  }

  private formatearFechaLegible(fecha: Date): string {
    return `${fecha.getDate()} ${MESES_CORTOS[fecha.getMonth()]} ${fecha.getFullYear()}`;
  }
}
