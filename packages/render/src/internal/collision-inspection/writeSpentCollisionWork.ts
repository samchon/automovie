import type { IMotionCollisionWorkBudget } from "./IMotionCollisionWorkBudget";

/** Write the work that a budget lost from its limits, for every kind that has one. */
export function writeSpentCollisionWork(
  limits: Readonly<IMotionCollisionWorkBudget>,
  budget: Readonly<IMotionCollisionWorkBudget>,
  spent: IMotionCollisionWorkBudget,
): void {
  for (
    const kind of
    Object.keys(limits) as (keyof IMotionCollisionWorkBudget)[]
  ) {
    const limit: number | null | undefined = limits[kind];
    const left: number | null | undefined = budget[kind];
    if (typeof limit === "number" && typeof left === "number")
      spent[kind] = limit - left;
  }
}
