import type { ICollisionWorkBudget } from "./ICollisionWorkBudget";

/** Whether `count` units of one kind of work are left. */
export function affordsCollisionWork(
  budget: Readonly<ICollisionWorkBudget>,
  kind: keyof ICollisionWorkBudget,
  count: number,
): boolean {
  const left: number | null | undefined = budget[kind];
  return left === undefined || left === null || left >= count;
}
