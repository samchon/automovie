import type { ILooseHold } from "./ILooseHold";

/** List every point that a hold holds, those included that only tell the axes of an end. */
export function listHeld({ a, b }: Pick<ILooseHold, "a" | "b">): readonly number[] {
  return [a, b].flatMap(({ points, site }) => [...points, ...(site?.points ?? [])]);
}
