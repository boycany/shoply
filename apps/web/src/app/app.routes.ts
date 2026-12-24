import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: $localize`:@@common.home:首頁`,
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'categories/:id',
    // Shown while loading; the page replaces it with the category name.
    title: $localize`:@@categories.title:商品分類`,
    loadComponent: () =>
      import('./features/product-list/category-page').then((m) => m.CategoryPage),
  },
  {
    path: 'products/:id',
    // Shown while loading; the page replaces it with the product name.
    title: $localize`:@@product.title:商品`,
    loadComponent: () =>
      import('./features/product-detail/product-detail-page').then((m) => m.ProductDetailPage),
  },
  {
    path: 'cart',
    title: $localize`:@@cart.title:購物車`,
    loadComponent: () => import('./features/cart/cart-page').then((m) => m.CartPage),
  },
  {
    path: 'search',
    // The page adds the keyword.
    title: $localize`:@@search.submit:搜尋`,
    loadComponent: () => import('./features/product-list/search-page').then((m) => m.SearchPage),
  },
  {
    // Must stay last: the router uses the first route that matches.
    path: '**',
    title: $localize`:@@notFound.title:找不到頁面`,
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
