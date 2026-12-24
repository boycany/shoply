import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { CloseIcon } from '../../../shared/ui/icons/close-icon';
import { NotificationStore } from '../../../stores/notification.store';

/**
 * Shows the notification of NotificationStore at the bottom centre of the screen. Once in the app.
 * Light, unlike the dark primary buttons it may lie over (e.g. the checkout button on a phone).
 *
 * Screen readers announce what appears inside an element with role="status" or role="alert", but
 * only when that element was on the page before. So both are always there, mostly empty.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CloseIcon, NgTemplateOutlet],
  selector: 'app-notification-area',
  template: `
    <!-- The area spans the page but lets clicks through; only the notification itself takes them -->
    <div class="pointer-events-none fixed inset-x-6 bottom-6 z-30 flex justify-center">
      <div role="status">
        <ng-container
          [ngTemplateOutlet]="message"
          [ngTemplateOutletContext]="{ $implicit: notifications.info() }"
        />
      </div>
      <div role="alert">
        <ng-container
          [ngTemplateOutlet]="message"
          [ngTemplateOutletContext]="{ $implicit: notifications.error() }"
        />
      </div>
    </div>

    <ng-template #message let-notification>
      <!-- @for with one entry: another id makes a new element, so the same text shown twice is
           animated and announced twice -->
      @for (item of notification ? [notification] : []; track item.id) {
        <div
          (mouseenter)="notifications.pause()"
          (mouseleave)="notifications.resume()"
          (focusin)="notifications.pause()"
          (focusout)="notifications.resume()"
          class="pointer-events-auto flex max-w-sm items-start gap-4 bg-line py-3 pr-3 pl-5 text-body-sm text-primary-dark shadow-lg shadow-primary-dark/20 motion-safe:animate-notification-in"
        >
          <p class="py-1.5">{{ item.text }}</p>
          <button
            type="button"
            aria-label="關閉通知"
            i18n-aria-label="@@notification.close"
            (click)="notifications.dismiss()"
            class="flex h-8 items-center p-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <app-close-icon />
          </button>
        </div>
      }
    </ng-template>
  `,
})
export class NotificationArea {
  protected readonly notifications = inject(NotificationStore);
}
