import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import type { CarouselSlide } from '@shoply/shared-types';

import { Button } from '../../shared/ui/button/button';
import { ChevronDownIcon } from '../../shared/ui/icons/chevron-down-icon';
import { HomeCarouselStore } from './home-carousel.store';
import { homeLinkCommands } from './home-link';

/**
 * Large pictures with a text, one at a time (Avion's "Dark Hero"). It never moves by itself: the
 * user decides, with the buttons or by swiping. The slides lie side by side in an element that
 * scrolls, so swiping is the browser's own scrolling, and scroll snapping stops it at a slide.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [Button, ChevronDownIcon, NgOptimizedImage, RouterLink],
  providers: [HomeCarouselStore],
  selector: 'app-home-carousel',
  templateUrl: './home-carousel.html',
})
export class HomeCarousel {
  readonly slides = input.required<CarouselSlide[]>();
  /** Loads the first picture right away, for a carousel at the top of the page. */
  readonly priority = input(false);

  protected readonly carousel = inject(HomeCarouselStore);
  protected readonly commands = homeLinkCommands;
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  constructor() {
    // Smooth or not is up to the CSS, which knows whether the user prefers reduced motion.
    effect(() => {
      const track = this.track().nativeElement;
      track.scrollLeft = this.carousel.index() * track.clientWidth;
    });
  }

  protected onScroll(): void {
    const { scrollLeft, clientWidth } = this.track().nativeElement;
    this.carousel.slideInView(Math.round(scrollLeft / clientWidth));
  }
}
