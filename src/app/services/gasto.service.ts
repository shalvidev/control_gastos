import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Gasto,
  GastosPaginadosResponse,
  ReporteGastosResponse,
  TipoPeriodoReporte
} from '../models/gasto';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GastoService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/gastos`;

  obtenerGastos(filtros?: {
    page?: number;
    limit?: number;
    q?: string;
  }): Observable<GastosPaginadosResponse> {
    let params = new HttpParams();

    if (filtros?.page) {
      params = params.set('page', String(filtros.page));
    }
    if (filtros?.limit) {
      params = params.set('limit', String(filtros.limit));
    }
    if (filtros?.q?.trim()) {
      params = params.set('q', filtros.q.trim());
    }

    return this.http.get<GastosPaginadosResponse>(
      this.apiUrl,
      { params, withCredentials: true }
    );
  }

  crearGasto(gasto: Gasto): Observable<Gasto> {
    return this.http.post<Gasto>(
      this.apiUrl,
      gasto,
      { withCredentials: true }
    );
  }

  actualizarGasto(id: number, gasto: Gasto): Observable<Gasto> {
    return this.http.put<Gasto>(
      `${this.apiUrl}/${id}`,
      gasto,
      { withCredentials: true }
    );
  }

  eliminarGasto(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`,
      { withCredentials: true }
    );
  }

  obtenerReporteGastos(filtros: {
    tipo: TipoPeriodoReporte;
    fechaInicio: string;
    fechaFin: string;
  }): Observable<ReporteGastosResponse> {
    const params = new HttpParams()
      .set('tipo', filtros.tipo)
      .set('fechaInicio', filtros.fechaInicio)
      .set('fechaFin', filtros.fechaFin);

    return this.http.get<ReporteGastosResponse>(
      `${this.apiUrl}/reporte`,
      { params, withCredentials: true }
    );
  }

  descargarReportePdf(filtros: {
    tipo: TipoPeriodoReporte;
    fechaInicio: string;
    fechaFin: string;
  }): Observable<HttpResponse<Blob>> {
    const params = new HttpParams()
      .set('tipo', filtros.tipo)
      .set('fechaInicio', filtros.fechaInicio)
      .set('fechaFin', filtros.fechaFin);

    return this.http.get(
      `${this.apiUrl}/reporte/pdf`,
      {
        params,
        withCredentials: true,
        observe: 'response',
        responseType: 'blob'
      }
    );
  }
}
