import type { ILooseCase } from "./ILooseCase";

/**
 * List the loose coordinates that keep their value from a second on because a statement locks them.
 *
 * Within the step nothing switches, so its rounds have one system.
 */
export function listLocked(
  { locks }: Pick<ILooseCase, "locks">,
  second: number,
): ReadonlySet<number> {
  return new Set(
    locks.flatMap(
      ({ number, during }) => (during.start <= second && second < during.end
        ? [number]
        : []),
    ),
  );
}
