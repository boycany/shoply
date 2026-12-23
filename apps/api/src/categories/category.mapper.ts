import type { Category, Locale } from '@shoply/shared-types';

import { CategoryEntity } from './schemas/category.schema.js';

export function toCategory(entity: CategoryEntity, locale: Locale): Category {
  return {
    id: entity._id,
    name: entity.name[locale],
    parentId: entity.parentId,
    ancestors: entity.ancestors,
  };
}
