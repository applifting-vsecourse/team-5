// Mirrors backend step-order (#67): display parent-first, walk children-then-parent.

export type OrderedStep = {
  id: string
  parentId?: string | null
  position: number
}

function rootsThenChildren<T extends OrderedStep>(
  steps: T[],
  emit: (root: T, children: T[]) => T[],
): T[] {
  const roots = steps
    .filter((step) => step.parentId == null)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  const childrenOf = (parentId: string) =>
    steps
      .filter((step) => step.parentId === parentId)
      .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  return roots.flatMap((root) => emit(root, childrenOf(root.id)))
}

export function walkOrder<T extends OrderedStep>(steps: T[]): T[] {
  return rootsThenChildren(steps, (root, children) => [...children, root])
}

export function walkOrderIds(steps: OrderedStep[]): string[] {
  return walkOrder(steps).map((step) => step.id)
}

/** Reorder a group of sibling steps (roots or children) and keep parent-first display order. */
export function reorderStepsByIds<T extends OrderedStep>(steps: T[], ids: string[]): T[] {
  const indexById = new Map(ids.map((id, index) => [id, index]))
  const updated = steps.map((step) => {
    const nextPosition = indexById.get(step.id)
    return nextPosition === undefined ? step : { ...step, position: nextPosition }
  })
  return rootsThenChildren(updated, (root, children) => [root, ...children])
}
