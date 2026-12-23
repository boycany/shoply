import { signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CategoriesStore, type CategoriesLoadState } from '../../../stores/categories.store';
import type { CategoryNode } from '../../../stores/category-tree';
import { MobileCategoryMenu } from './mobile-category-menu';
import { MobileMenuStore } from './mobile-menu.store';

function node(id: string, name: string, children: CategoryNode[] = []): CategoryNode {
  return { id, name, parentId: null, ancestors: [], children };
}

const TREE: CategoryNode[] = [
  node('c-3c', '3C 家電', [node('c-phone', '手機與平板', [node('c-smartphone', '智慧型手機')])]),
  node('c-beauty', '美妝保養'),
];

describe('MobileCategoryMenu', () => {
  let fixture: ComponentFixture<MobileCategoryMenu>;
  let host: HTMLElement;
  let menu: InstanceType<typeof MobileMenuStore>;
  let loadState: WritableSignal<CategoriesLoadState>;
  let reload: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    loadState = signal('ready');
    reload = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        // In the app Header provides this store; here the test injector does.
        MobileMenuStore,
        provideRouter([]),
        { provide: CategoriesStore, useValue: { tree: signal(TREE), loadState, reload } },
      ],
    });
    menu = TestBed.inject(MobileMenuStore);
    fixture = TestBed.createComponent(MobileCategoryMenu);
    host = fixture.nativeElement as HTMLElement;
    // Renders and runs the after-render hooks that open the dialog and move focus.
    TestBed.tick();
  });

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog') as HTMLDialogElement;
  }

  function heading(): string | undefined {
    return host.querySelector('h2')?.textContent?.trim();
  }

  function rows(): string[] {
    return Array.from(host.querySelectorAll('nav li')).map(
      (row) => row.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  }

  function button(label: string): HTMLButtonElement {
    const found = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) =>
        candidate.getAttribute('aria-label') === label ||
        candidate.textContent?.trim().startsWith(label),
    );
    if (!found) {
      throw new Error(`No button "${label}"`);
    }
    return found;
  }

  function open(): void {
    menu.open();
    TestBed.tick();
  }

  it('renders nothing inside the closed dialog', () => {
    expect(dialog().open).toBe(false);
    expect(host.querySelector('nav')).toBeNull();
  });

  it('opens as a modal dialog listing the root categories', () => {
    open();

    expect(dialog().open).toBe(true);
    expect(heading()).toBe('商品分類');
    expect(rows()).toEqual(['3C 家電，查看子分類', '美妝保養']);
    // A category without children is a plain link.
    expect(host.querySelector('a#mobile-category-c-beauty')?.getAttribute('href')).toBe(
      '/categories/c-beauty',
    );
  });

  it('drills into a category, with a link to all of it and focus on the new heading', () => {
    open();

    button('3C 家電').click();
    TestBed.tick();

    expect(heading()).toBe('3C 家電');
    expect(rows()).toEqual(['查看全部3C 家電 →', '手機與平板，查看子分類']);
    expect(host.querySelector('nav a')?.getAttribute('href')).toBe('/categories/c-3c');
    expect(document.activeElement).toBe(host.querySelector('h2'));
  });

  it('goes back one level, with focus on the category it came from', () => {
    open();
    button('3C 家電').click();
    TestBed.tick();
    button('手機與平板').click();
    TestBed.tick();
    expect(heading()).toBe('手機與平板');

    button('返回上一層').click();
    TestBed.tick();

    expect(heading()).toBe('3C 家電');
    expect(document.activeElement).toBe(host.querySelector('#mobile-category-c-phone'));
  });

  it('closes from its close button', () => {
    open();

    button('關閉分類選單').click();
    TestBed.tick();

    expect(menu.isOpen()).toBe(false);
    expect(dialog().open).toBe(false);
  });

  it('keeps the store in step when the browser closes the dialog, e.g. on Escape', () => {
    open();

    dialog().close();
    TestBed.tick();

    expect(menu.isOpen()).toBe(false);
  });

  it('closes on a click on the backdrop, but not inside the drawer', () => {
    open();

    host.querySelector('h2')?.click();
    expect(menu.isOpen()).toBe(true);

    // A click on the backdrop reaches the dialog element itself.
    dialog().click();
    TestBed.tick();
    expect(menu.isOpen()).toBe(false);
  });

  it('offers a retry when the categories failed to load', () => {
    loadState.set('error');
    open();

    expect(host.querySelector('nav [role="status"]')?.textContent?.trim()).toBe('分類載入失敗');
    button('重試').click();

    expect(reload).toHaveBeenCalledOnce();
  });
});
