import type { HomeLink } from '@shoply/shared-types';

/** Where a link of the home page leads, for [routerLink]. The API names the target, not a URL. */
export function homeLinkCommands({ target, targetId }: HomeLink): string[] {
  switch (target) {
    case 'category':
      return ['/categories', targetId];
    case 'product':
      return ['/products', targetId];
  }
}
