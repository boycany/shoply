import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import type { CartItem } from '@shoply/shared-types';

import { CartStore, type CartState } from '../../stores/cart.store';
import { NotificationStore } from '../../stores/notification.store';
import { CartItemRow } from './cart-item-row';
import { CartPage } from './cart-page';

// Without a name or an image, so these tests are only about the page.
const GONE: CartItem = { productId: 'p1', sku: 'a', quantity: 1, availability: 'discontinued' };

describe('CartPage', () => {
  let fixture: ComponentFixture<CartPage>;
  let host: HTMLElement;
  const cart = {
    reload: vi.fn(),
    updateQuantity: vi.fn(),
    removeItem: vi.fn(),
  };

  function render(cartState: CartState, items: CartItem[] = []): void {
    vi.resetAllMocks();
    const store = {
      ...cart,
      cartState: signal(cartState),
      items: signal(items),
      subtotal: signal(2500),
      isPending: () => false,
    };
    TestBed.configureTestingModule({
      providers: [{ provide: CartStore, useValue: store }, provideRouter([])],
    });
    fixture = TestBed.createComponent(CartPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function row(): CartItemRow {
    return fixture.debugElement.query(By.directive(CartItemRow)).componentInstance as CartItemRow;
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll('button')].find((el) => el.textContent?.trim() === text);
  }

  it('asks for current prices and stock when it opens', () => {
    render('ready', [GONE]);

    expect(cart.reload).toHaveBeenCalledOnce();
  });

  it.each(['loading', 'ready', 'empty', 'error'] as const)('has one heading when %s', (state) => {
    render(state, [GONE]);

    const headings = host.querySelectorAll('h1');
    expect(headings.length).toBe(1);
    expect(headings[0].textContent?.trim()).toBe('購物車');
  });

  it('lists the items with the subtotal, and says what is left out', () => {
    render('ready', [GONE, { ...GONE, sku: 'b' }]);

    expect(host.querySelectorAll('ul > li').length).toBe(2);
    expect(host.textContent).toContain('NT$2,500');
    expect(host.textContent).toContain('不包含目前無法購買的商品');
  });

  it('links to the shop when the cart is empty', () => {
    render('empty');

    expect(host.textContent).toContain('購物車是空的');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/');
  });

  it('loads again after an error', () => {
    render('error');
    cart.reload.mockClear();

    button('重試')?.click();

    expect(cart.reload).toHaveBeenCalledOnce();
  });

  it('explains why a quantity could not be changed', async () => {
    render('ready', [GONE]);
    const details = { sku: 'a', availableStock: 3, quantityInCart: 0 };
    cart.updateQuantity.mockRejectedValue(
      new HttpErrorResponse({ status: 409, error: { code: 'INSUFFICIENT_STOCK', details } }),
    );

    row().quantityChange.emit(5);
    await fixture.whenStable();

    expect(cart.updateQuantity).toHaveBeenCalledWith('a', 5);
    expect(TestBed.inject(NotificationStore).error()?.text).toBe('庫存只剩 3 件。');
  });

  it('says that an item was removed, and moves the focus to the heading', async () => {
    render('ready', [GONE]);
    document.body.append(host);
    cart.removeItem.mockResolvedValue(undefined);

    row().remove.emit();
    await fixture.whenStable();

    expect(cart.removeItem).toHaveBeenCalledWith('a');
    expect(TestBed.inject(NotificationStore).info()?.text).toBe('已從購物車移除');
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });

  it('says that the checkout is not available', () => {
    render('ready', [GONE]);

    button('前往結帳')?.click();

    expect(TestBed.inject(NotificationStore).info()?.text).toBe('此系統為 DEMO 版，功能尚未開放');
  });
});
