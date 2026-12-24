import { signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CartStore } from '../../../stores/cart.store';
import { CategoriesStore, type CategoriesLoadState } from '../../../stores/categories.store';
import type { CategoryNode } from '../../../stores/category-tree';
import { HOVER_DELAY_MS } from './category-menu.store';
import { Header } from './header';

const TREE: CategoryNode[] = [
  {
    id: 'c-a',
    name: '分類 A',
    parentId: null,
    ancestors: [],
    children: [
      {
        id: 'c-a-1',
        name: '子分類 A-1',
        parentId: 'c-a',
        ancestors: ['c-a'],
        children: [
          {
            id: 'c-a-1-1',
            name: '孫分類 A-1-1',
            parentId: 'c-a-1',
            ancestors: ['c-a', 'c-a-1'],
            children: [],
          },
        ],
      },
    ],
  },
  { id: 'c-b', name: '分類 B', parentId: null, ancestors: [], children: [] },
];

describe('Header', () => {
  let fixture: ComponentFixture<Header>;
  let host: HTMLElement;
  let tree: WritableSignal<CategoryNode[]>;
  let loadState: WritableSignal<CategoriesLoadState>;
  let reload: ReturnType<typeof vi.fn>;
  let cartQuantity: WritableSignal<number>;

  beforeEach(async () => {
    tree = signal(TREE);
    loadState = signal('ready');
    reload = vi.fn();
    cartQuantity = signal(0);
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([]),
        // Loading is covered by the CategoriesStore tests; here the header just needs a tree.
        { provide: CategoriesStore, useValue: { tree, loadState, reload } },
        { provide: CartStore, useValue: { totalQuantity: cartQuantity } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function trigger(name: string): HTMLButtonElement {
    const button = Array.from(host.querySelectorAll<HTMLButtonElement>('nav button')).find(
      (element) => element.textContent?.trim() === name,
    );
    if (!button) {
      throw new Error(`No category button named "${name}"`);
    }
    return button;
  }

  function panel(): HTMLElement | null {
    return host.querySelector('app-category-mega-menu');
  }

  /** A real mouse click reports how many times it clicked in `detail`. */
  function clickWithMouse(element: HTMLElement): void {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    fixture.detectChanges();
  }

  /** Enter or Space on a button fires a click whose `detail` is 0. */
  function activateWithKeyboard(element: HTMLElement): void {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
    fixture.detectChanges();
  }

  it('renders the logo, the cart link and one button per root category', () => {
    expect(host.querySelector('a[href="/"]')?.textContent?.trim()).toBe('Shoply');
    expect(host.querySelector('a[href="/cart"]')?.getAttribute('href')).toBe('/cart');
    expect(
      Array.from(host.querySelectorAll('nav button')).map((button) => button.textContent?.trim()),
    ).toEqual(['分類 A', '分類 B']);
    expect(trigger('分類 A').getAttribute('aria-expanded')).toBe('false');
    expect(panel()).toBeNull();
  });

  it('expands a panel on mouse click and links the button to it', () => {
    const button = trigger('分類 A');

    clickWithMouse(button);

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(panel()?.id);
    expect(panel()?.textContent).toContain('子分類 A-1');
    expect(panel()?.textContent).toContain('孫分類 A-1-1');
  });

  it('opens and closes from the keyboard', () => {
    const button = trigger('分類 A');

    activateWithKeyboard(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    activateWithKeyboard(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel()).toBeNull();
  });

  it('places the panel right after its button, so Tab moves straight into it', () => {
    const button = trigger('分類 A');

    clickWithMouse(button);

    expect(button.nextElementSibling).toBe(panel());
  });

  it('closes on Escape and returns focus to the button', () => {
    const button = trigger('分類 A');
    clickWithMouse(button);
    const linkInPanel = panel()?.querySelector('a');
    linkInPanel?.focus();

    linkInPanel?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('has a labelled close button in the panel, after the category links', () => {
    clickWithMouse(trigger('分類 A'));

    const focusable = Array.from(panel()?.querySelectorAll('a, button') ?? []);
    const closeButton = focusable.at(-1);
    expect(closeButton?.tagName).toBe('BUTTON');
    expect(closeButton?.getAttribute('aria-label')).toBe('關閉分類選單');
  });

  it('closes from the close button and returns focus to the category button', () => {
    const button = trigger('分類 A');
    clickWithMouse(button);
    const closeButton = panel()?.querySelector<HTMLElement>('button[aria-label="關閉分類選單"]');

    clickWithMouse(closeButton as HTMLElement);

    expect(panel()).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('closes when clicking outside the menu', () => {
    clickWithMouse(trigger('分類 A'));

    clickWithMouse(document.body);

    expect(panel()).toBeNull();
  });

  it('stays open when clicking blank space inside the panel', () => {
    clickWithMouse(trigger('分類 A'));
    const blankArea = panel()?.firstElementChild as HTMLElement;

    clickWithMouse(blankArea);

    expect(panel()).not.toBeNull();
  });

  it('closes when focus moves to an element outside the menu', () => {
    const button = trigger('分類 A');
    clickWithMouse(button);
    const cartLink = host.querySelector<HTMLElement>('a[href="/cart"]');

    button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: cartLink }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
  });

  it('expands on hover after the delay', () => {
    vi.useFakeTimers();
    const item = trigger('分類 B').closest('li') as HTMLElement;

    item.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(HOVER_DELAY_MS);
    fixture.detectChanges();

    expect(trigger('分類 B').getAttribute('aria-expanded')).toBe('true');
  });

  describe('cart link', () => {
    function cartLinkText(): string | undefined {
      return host.querySelector('a[href="/cart"]')?.textContent?.replace(/\s+/g, '');
    }

    it('shows no number while the cart is empty', () => {
      expect(cartLinkText()).toBe('購物車');
    });

    it('shows how many products are in the cart, in words for screen readers', () => {
      cartQuantity.set(3);
      fixture.detectChanges();

      expect(cartLinkText()).toBe('購物車3，3件商品');
      expect(host.querySelector('a[href="/cart"] span[aria-hidden]')?.textContent).toContain('3');
    });

    it('keeps the number short', () => {
      cartQuantity.set(120);
      fixture.detectChanges();

      expect(cartLinkText()).toBe('購物車99+，120件商品');
    });
  });

  it('opens the mobile category menu from the menu button', () => {
    const menuButton = host.querySelector<HTMLButtonElement>('button[aria-label="開啟分類選單"]');
    expect(menuButton?.getAttribute('aria-haspopup')).toBe('dialog');

    menuButton?.click();
    TestBed.tick();

    expect(host.querySelector<HTMLDialogElement>('app-mobile-category-menu dialog')?.open).toBe(
      true,
    );
  });

  it('opens the search panel from the magnifier button', () => {
    const searchButton = host.querySelector<HTMLButtonElement>('button[aria-label="開啟搜尋"]');
    expect(searchButton?.getAttribute('aria-haspopup')).toBe('dialog');

    searchButton?.click();
    TestBed.tick();

    expect(host.querySelector<HTMLDialogElement>('app-search-panel dialog')?.open).toBe(true);
  });

  describe('before the categories are ready', () => {
    it('keeps the height of the category row while loading', () => {
      // Like the real store: no tree until the categories arrive.
      tree.set([]);
      loadState.set('loading');
      fixture.detectChanges();

      expect(host.querySelectorAll('nav button')).toHaveLength(0);
      // jsdom has no layout, so check the class that reserves one line of height.
      expect(host.querySelector('nav ul')?.classList).toContain('min-h-6');
    });

    it('says the categories failed to load and offers a retry', () => {
      tree.set([]);
      loadState.set('error');
      fixture.detectChanges();

      expect(host.querySelector('nav [role="status"]')?.textContent?.trim()).toBe('分類載入失敗');
      const retry = host.querySelector<HTMLButtonElement>('nav button');
      expect(retry?.textContent?.trim()).toBe('重試');

      retry?.click();

      expect(reload).toHaveBeenCalledOnce();
    });
  });
});
