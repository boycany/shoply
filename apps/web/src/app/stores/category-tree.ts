import type { Category } from '@shoply/shared-types';

/** A category together with its child categories, built on the frontend for navigation. */
export interface CategoryNode extends Category {
  children: CategoryNode[];
}

/**
 * Turns the flat category list from the API into a tree of root categories.
 * Children keep the order of the input array.
 * A category whose parent is missing is skipped (with its whole subtree) and reported in the console.
 */
export function buildCategoryTree(categories: readonly Category[]): CategoryNode[] {
  // First pass: create every node, so a child can find its parent regardless of input order.
  const nodesById = new Map<string, CategoryNode>();
  for (const category of categories) {
    nodesById.set(category.id, { ...category, children: [] });
  }

  // Second pass: attach each node to its parent, or collect it as a root.
  const roots: CategoryNode[] = [];
  // A Map iterates in insertion order, so this still follows the input order.
  for (const node of nodesById.values()) {
    if (node.parentId === null) {
      roots.push(node);
      continue;
    }

    const parent = nodesById.get(node.parentId);
    if (!parent) {
      console.warn(`Category "${node.id}" has an unknown parent "${node.parentId}".`);
      continue;
    }

    parent.children.push(node);
  }

  return roots;
}
