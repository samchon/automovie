import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseHold } from "./ILooseHold";
import { soleOrigin } from "./soleOrigin";

/**
 * Find for each hold which one it was before the mesh of a part changed.
 *
 * Those of statements and the loops of rigs stay in their order. A point that a rig fixes and that is
 * there twice is held twice, and both go on with what the one had.
 *
 * @returns The number of the earlier hold, or -1 for a new one.
 */
export function traceHolds(
  before: readonly ILooseHold[],
  after: readonly ILooseHold[],
  growth: ILooseGrowth,
): readonly number[] {
  function nameOf(
    { statement, a, b }: ILooseHold,
    trace: (point: number) => number,
  ): string {
    return statement >= 0
      ? `${statement}`
      : `/${[...a.points, ...b.points].map(trace).join()}`;
  }
  const known: Map<string, number[]> = new Map();
  for (const [hold, one] of before.entries()) {
    const name: string = nameOf(one, (point) => point);
    known.set(name, [...(known.get(name) ?? []), hold]);
  }
  const met: Map<string, number> = new Map();
  return after.map((one) => {
    const name: string = nameOf(one, (point) => soleOrigin(growth, point));
    const turn: number = met.get(name) ?? 0;
    met.set(name, turn + 1);
    const own: readonly number[] | undefined = known.get(name);
    return own ? own[Math.min(turn, own.length - 1)] : -1;
  });
}
