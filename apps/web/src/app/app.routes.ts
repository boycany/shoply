import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/product-detail/product-detail-page').then((m) => m.ProductDetailPage),
  },
];
