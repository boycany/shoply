import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { PromoSection } from '@shoply/shared-types';

import { Button } from '../../shared/ui/button/button';
import { homeLinkCommands } from './home-link';

/** A text beside a picture (Avion's "Features, Split Image Right"); above it on small screens. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block lg:grid lg:min-h-151 lg:grid-cols-2' },
  imports: [Button, NgOptimizedImage, RouterLink],
  selector: 'app-home-promo',
  template: `
    <div class="flex flex-col items-start px-6 py-12 lg:px-20 lg:py-18">
      <h2 class="font-display text-h4 text-balance text-primary-dark lg:text-h3">
        {{ promo().title }}
      </h2>
      <p class="mt-4 text-body-md text-body lg:mt-6 lg:max-w-134">{{ promo().text }}</p>
      <a
        appButton
        variant="secondary"
        [routerLink]="commands()"
        class="mt-10 w-full lg:mt-auto lg:w-auto"
        >{{ promo().link.label }}</a
      >
    </div>
    <div class="relative aspect-390/358 bg-surface lg:aspect-auto">
      <img
        [ngSrc]="promo().imageUrl"
        alt=""
        fill
        [priority]="priority()"
        sizes="(min-width: 1024px) 50vw, 100vw"
        class="object-cover"
      />
    </div>
  `,
})
export class HomePromo {
  readonly promo = input.required<PromoSection>();
  /** Loads the picture right away, for a promo at the top of the page. */
  readonly priority = input(false);

  protected readonly commands = computed(() => homeLinkCommands(this.promo().link));
}
