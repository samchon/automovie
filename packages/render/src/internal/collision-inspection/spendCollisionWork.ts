import type { ICollisionWorkBudget } from "./ICollisionWorkBudget";
import { affordsCollisionWork } from "./affordsCollisionWork";

/**
 * Charge `count` units of one kind of work before doing it.
 *
 * @returns False, with nothing charged, when fewer units are left.
 */
export function spendCollisionWork(
  budget: ICollisionWorkBudget,
  kind: keyof ICollisionWorkBudget,
  count: number,
): boolean {
  if (!affordsCollisionWork(budget, kind, count)) return false;
  const left: number | null | undefined = budget[kind];
  if (typeof left === "number") budget[kind] = left - count;
  return true;
}
