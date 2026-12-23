import { ChangeDetectionStrategy, Component } from '@angular/core';

import { NotFound } from '../../shared/ui/not-found/not-found';

/** The wildcard route: any URL that matches no other route. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NotFound],
  selector: 'app-not-found-page',
  template: `
    <main>
      <app-not-found />
    </main>
  `,
})
export class NotFoundPage {}
