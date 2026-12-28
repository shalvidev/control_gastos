import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Gasto, GastosPaginadosResponse } from '../models/gasto';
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
}
