import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Grey blocks in the shape of the first two sections, shown while the home page loads. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'app-home-skeleton',
  template: `
    <p class="sr-only" role="status" i18n="@@home.loading">首頁載入中…</p>

    <!-- Padding, like the carousel: a margin would collapse through <main> and push all of it down,
         and it would jump back up when the content arrives -->
    <div aria-hidden="true" class="motion-safe:animate-pulse lg:pt-15">
      <!-- lg:mb-15 is the room for the dots and arrows below the carousel -->
      <div class="h-160 bg-surface lg:mx-20 lg:mb-15 lg:h-146"></div>
      <div class="px-6 py-12 lg:px-20 lg:py-20">
        <div class="h-7 w-40 bg-surface lg:h-11.25"></div>
        <div class="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:mt-8 lg:gap-x-5">
          @for (card of [1, 2, 3, 4]; track card) {
            <div class="aspect-305/375 bg-surface"></div>
          }
        </div>
      </div>
    </div>
  `,
})
export class HomeSkeleton {}
