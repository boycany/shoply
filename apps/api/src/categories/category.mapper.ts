import type { Category } from '@shoply/shared-types';

import { CategoryEntity } from './schemas/category.schema.js';

export function toCategory(entity: CategoryEntity): Category {
  return {
    id: entity._id,
    name: entity.name,
    parentId: entity.parentId,
    ancestors: entity.ancestors,
  };
}
