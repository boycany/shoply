import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { PromoSection } from '@shoply/shared-types';

import { HomePromo } from './home-promo';

const PROMO: PromoSection = {
  id: 'pillows',
  type: 'promo',
  title: '睡得好，從枕頭開始',
  text: '依照你習慣的睡姿挑選。',
  imageUrl: 'https://example.com/pillows.jpg',
  link: { label: '挑選枕頭', target: 'category', targetId: 'c-pillow' },
};

describe('HomePromo', () => {
  it('shows the text, the picture and the link', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        provideRouter([]),
      ],
    });
    const fixture = TestBed.createComponent(HomePromo);
    fixture.componentRef.setInput('promo', PROMO);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('h2')?.textContent?.trim()).toBe('睡得好，從枕頭開始');
    expect(host.querySelector('p')?.textContent).toBe('依照你習慣的睡姿挑選。');
    expect(host.querySelector('img')?.getAttribute('src')).toBe(PROMO.imageUrl);
    expect(host.querySelector('a')?.textContent).toBe('挑選枕頭');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/categories/c-pillow');
  });
});
