import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'evento/:eventId/**',
    renderMode: RenderMode.Server,
  },
  {
    path: 'acceso-denegado',
    renderMode: RenderMode.Server,
    status: 403,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
    status: 404,
  },
];
