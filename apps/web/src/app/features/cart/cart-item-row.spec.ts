import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Mock } from 'vitest';

import type { CartItem, ListedCartItem } from '@shoply/shared-types';

import { CartItemRow } from './cart-item-row';

function cartItem(overrides: Partial<ListedCartItem> = {}): CartItem {
  return {
    productId: 'p001',
    sku: 'p001-blk-128',
    quantity: 2,
    availability: 'available',
    name: 'Nova X5',
    imageUrl: 'https://example.com/p001-1.jpg',
    options: { color: '曜石黑', capacity: '128GB' },
    unitPrice: 1000,
    priceWhenAdded: 1000,
    priceChange: 'none',
    availableStock: 50,
    ...overrides,
  };
}

describe('CartItemRow', () => {
  let fixture: ComponentFixture<CartItemRow>;
  let host: HTMLElement;
  let quantityChange: Mock<(quantity: number) => void>;
  let remove: Mock<() => void>;

  function render(item: CartItem): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        provideRouter([]),
      ],
    });
    fixture = TestBed.createComponent(CartItemRow);
    fixture.componentRef.setInput('item', item);
    quantityChange = vi.fn();
    remove = vi.fn();
    fixture.componentInstance.quantityChange.subscribe(quantityChange);
    fixture.componentInstance.remove.subscribe(remove);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function set(input: 'item' | 'pending', value: unknown): void {
    fixture.componentRef.setInput(input, value);
    fixture.detectChanges();
  }

  function select(): HTMLSelectElement {
    return host.querySelector('select') as HTMLSelectElement;
  }

  function pick(quantity: number): void {
    select().value = String(quantity);
    select().dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function removeButton(): HTMLButtonElement {
    return host.querySelector('button') as HTMLButtonElement;
  }

  it('shows the product, its options, the price and the total', () => {
    render(cartItem());

    expect(host.querySelector('h2 a')?.textContent).toBe('Nova X5');
    expect(host.querySelector('h2 a')?.getAttribute('href')).toBe('/products/p001');
    expect(host.textContent).toContain('曜石黑 / 128GB');
    expect(host.textContent).toContain('NT$1,000');
    expect(host.textContent).toContain('NT$2,000');
  });

  it('names its controls after the variant', () => {
    render(cartItem());

    expect(select().getAttribute('aria-label')).toBe('數量：Nova X5 曜石黑 / 128GB');
    expect(removeButton().getAttribute('aria-label')).toBe('移除 Nova X5 曜石黑 / 128GB');
  });

  it('keeps the priority of its image when it becomes the first row', () => {
    render(cartItem());

    fixture.componentRef.setInput('imagePriority', true);

    // NgOptimizedImage throws when the priority changes.
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it.each([
    [{ quantity: 2, availableStock: 50 }, 20],
    [{ quantity: 2, availableStock: 5 }, 5],
    [{ quantity: 30, availableStock: 50 }, 30],
  ])('offers for %o up to %i', (overrides, last) => {
    render(cartItem(overrides));

    expect(select().options.length).toBe(last);
    expect(select().value).toBe(String(overrides.quantity));
  });

  it('keeps what was picked while it is sent, and goes back when it failed', () => {
    render(cartItem());

    pick(5);
    set('pending', true);
    expect(quantityChange).toHaveBeenCalledWith(5);
    expect(select().value).toBe('5');

    // The cart did not change.
    set('pending', false);
    expect(select().value).toBe('2');
  });

  it('keeps the last pick when an earlier one is answered', () => {
    render(cartItem());
    pick(3);
    set('pending', true);
    pick(4);

    // The answer to the first change arrives; the second one is still waiting.
    set('item', cartItem({ quantity: 3 }));
    expect(select().value).toBe('4');

    fixture.componentRef.setInput('item', cartItem({ quantity: 4 }));
    set('pending', false);
    expect(select().value).toBe('4');
  });

  it('says when there is less in stock than in the cart, without a total', () => {
    render(cartItem({ availability: 'insufficient-stock', quantity: 5, availableStock: 3 }));

    expect(host.textContent).toContain('庫存只剩 3 件，請調整數量');
    expect(host.textContent).not.toContain('NT$5,000');
    expect(select().value).toBe('5');
    expect(select().selectedOptions[0].disabled).toBe(true);
  });

  it('cannot change the quantity of a sold-out item', () => {
    render(cartItem({ availability: 'out-of-stock', availableStock: 0 }));

    expect(host.textContent).toContain('已售完');
    expect(select().disabled).toBe(true);
    expect(select().value).toBe('2');
  });

  it.each([
    [{ priceChange: 'decreased', priceWhenAdded: 1200 } as const, '比加入時便宜 NT$200'],
    [{ priceChange: 'increased', priceWhenAdded: 900 } as const, '比加入時貴 NT$100'],
  ])('tells about a new price: %o', (overrides, text) => {
    render(cartItem(overrides));

    expect(host.textContent).toContain(text);
  });

  it('shows only a message and a remove button for a discontinued product', () => {
    render({ productId: 'p001', sku: 'a', quantity: 1, availability: 'discontinued' });

    expect(host.textContent?.replace(/\s+/g, '')).toBe('此商品已下架移除');
    expect(removeButton().getAttribute('aria-label')).toBe('移除 已下架的商品');
    removeButton().click();
    expect(remove).toHaveBeenCalledOnce();
  });

  it('ignores the remove button while a change is on its way', () => {
    render(cartItem());
    set('pending', true);

    removeButton().click();

    expect(remove).not.toHaveBeenCalled();
    expect(host.getAttribute('aria-busy')).toBe('true');
  });
});
