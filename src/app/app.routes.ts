
import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    {
        path: 'login',
        loadComponent: () =>
            import('./components/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: 'registro',
        loadComponent: () =>
            import('./components/registro/registro.component').then(m => m.RegistroComponent)
    },
    {
        path: 'olvide-password',
        loadComponent: () =>
            import('./components/olvide-password/olvide-password.component').then(m => m.OlvidePasswordComponent)
    },
    {
        path: 'restablecer-password',
        loadComponent: () =>
            import('./components/restablecer-password/restablecer-password.component').then(m => m.RestablecerPasswordComponent)
    },
    {
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
    },
    {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
    },
    {
        path: '**',
        redirectTo: 'dashboard'
    }
];
