import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'products/:id',
    // Shown while loading; the page replaces it with the product name.
    title: '商品',
    loadComponent: () =>
      import('./features/product-detail/product-detail-page').then((m) => m.ProductDetailPage),
  },
];
