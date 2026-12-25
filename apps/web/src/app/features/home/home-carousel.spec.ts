import { PRECONNECT_CHECK_BLOCKLIST } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { CarouselSlide } from '@shoply/shared-types';

import { HomeCarousel } from './home-carousel';

function slide(id: string): CarouselSlide {
  return {
    id,
    title: `標題 ${id}`,
    text: `內文 ${id}`,
    imageUrl: `https://example.com/${id}.jpg`,
    link: { label: '看更多', target: 'category', targetId: `c-${id}` },
  };
}

describe('HomeCarousel', () => {
  let fixture: ComponentFixture<HomeCarousel>;
  let host: HTMLElement;

  function render(slides: CarouselSlide[]): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: PRECONNECT_CHECK_BLOCKLIST, useValue: ['https://example.com'] },
        provideRouter([]),
      ],
    });
    fixture = TestBed.createComponent(HomeCarousel);
    fixture.componentRef.setInput('slides', slides);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function click(label: string): void {
    host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)?.click();
    fixture.detectChanges();
  }

  /** The titles that the keyboard and screen readers can reach. */
  function reachable(): (string | undefined)[] {
    return [...host.querySelectorAll('h2')]
      .filter((heading) => heading.closest('[inert]') === null)
      .map((heading) => heading.textContent?.trim());
  }

  it('shows the title, text and link of a slide', () => {
    render([slide('a')]);

    expect(host.querySelector('h2')?.textContent?.trim()).toBe('標題 a');
    expect(host.textContent).toContain('內文 a');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/categories/c-a');
  });

  it('has no controls for a single slide', () => {
    render([slide('a')]);

    expect(host.querySelector('button')).toBeNull();
  });

  it('lets only the current slide be reached', () => {
    render([slide('a'), slide('b'), slide('c')]);
    expect(reachable()).toEqual(['標題 a']);

    click('下一張');
    expect(reachable()).toEqual(['標題 b']);

    click('上一張');
    click('上一張');
    expect(reachable()).toEqual(['標題 c']);
  });

  it('goes to a slide by its dot, marks the dot and announces the slide', () => {
    render([slide('a'), slide('b'), slide('c')]);

    click('標題 c');

    expect(reachable()).toEqual(['標題 c']);
    const current = host.querySelectorAll('button[aria-current="true"]');
    expect(current.length).toBe(1);
    expect(current[0].getAttribute('aria-label')).toBe('標題 c');
    expect(host.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, '')).toBe(
      '第3張，共3張：標題c',
    );
  });
});
