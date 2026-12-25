import { afterNextRender, DestroyRef, Directive, ElementRef, inject, output } from '@angular/core';

/** How far below the screen an element counts as near: there is time to load before it shows. */
const MARGIN = '600px 0px';

/**
 * Tells once when the element comes near the visible part of the page, or is there already.
 * To be told again, render the element anew.
 */
@Directive({
  selector: '[appNearViewport]',
})
export class NearViewport {
  readonly appNearViewport = output();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            this.appNearViewport.emit();
          }
        },
        { rootMargin: MARGIN },
      );
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
