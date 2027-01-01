import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const injector = inject(Injector);

  const esPeticionApi = req.url.startsWith(environment.apiUrl);
  const peticion = esPeticionApi
    ? req.clone({ withCredentials: true })
    : req;

  return next(peticion).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && esPeticionApi) {
        const esRutaPublicaAuth =
          req.url.includes('/auth/login') ||
          req.url.includes('/auth/register') ||
          req.url.includes('/auth/logout') ||
          req.url.includes('/auth/forgot-password') ||
          req.url.includes('/auth/reset-password');

        if (!esRutaPublicaAuth) {
          injector.get(AuthService).establecerUsuario(null);
          const urlActual = router.url;
          const enVistaPublica =
            urlActual.startsWith('/login') ||
            urlActual.startsWith('/registro') ||
            urlActual.startsWith('/olvide-password') ||
            urlActual.startsWith('/restablecer-password');

          if (!enVistaPublica) {
            router.navigate(['/login']);
          }
        }
      }

      return throwError(() => error);
    })
  );
};
