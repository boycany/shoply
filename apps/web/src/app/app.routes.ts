import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: '首頁',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'categories/:id',
    // Shown while loading; the page replaces it with the category name.
    title: '商品分類',
    loadComponent: () =>
      import('./features/product-list/category-page').then((m) => m.CategoryPage),
  },
  {
    path: 'products/:id',
    // Shown while loading; the page replaces it with the product name.
    title: '商品',
    loadComponent: () =>
      import('./features/product-detail/product-detail-page').then((m) => m.ProductDetailPage),
  },
  {
    path: 'search',
    // The page adds the keyword.
    title: '搜尋',
    loadComponent: () => import('./features/product-list/search-page').then((m) => m.SearchPage),
  },
  {
    // Must stay last: the router uses the first route that matches.
    path: '**',
    title: '找不到頁面',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
