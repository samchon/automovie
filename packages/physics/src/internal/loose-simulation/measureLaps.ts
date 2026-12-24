import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseWeave } from "./ILooseWeave";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { findCross } from "./findCross";
import { meetPieces } from "./meetPieces";
import { readFoot } from "./readFoot";

/**
 * Tell whether cords may have passed each other in a step, over its whole way.
 *
 * Two pieces that were not listed must not touch at all. Of others the middles must not come nearer than half of
 * the distance at which they touch, or than half of what they had at the begin when they lay deeper in each other.
 *
 * @param laps What was listed for the step.
 * @param before Places of all points at its begin.
 * @param after The same at its end.
 * @returns 0 when none did, and a number above 1 when some may have.
 */
export function measureLaps(
  one: ILooseCase,
  weave: ILooseWeave,
  laps: readonly ILooseLapPair[],
  before: Float64Array,
  after: Float64Array,
): number {
  const { cords, owners, masses, pieces } = one;
  const count: number = pieces.length / 2;
  if (weave.crosses.size === 0 || count < 2) return 0;
  const listed: Map<number, ILooseLapPair> = new Map(
    laps.flatMap((pair) => (pair.a >= masses.length
      ? [[(pair.a - masses.length) * count + pair.b, pair] as const]
      : [])),
  );
  const groups: readonly (readonly [number, number])[] = Array.from(
    { length: count },
    (_, piece) => [pieces[2 * piece], pieces[2 * piece + 1]],
  );
  const boxes: Float64Array = boundPoints(
    [before, after],
    groups,
    groups.map(([a]) => cords[owners[a]].cord.radius),
  );
  const tree: IBoxTree = buildBoxTree(boxes);
  for (let a: number = 0; a < count; ++a)
    for (const b of findBoxes(tree, boxes, boxes, a, a + 1)) {
      const cross: ILooseCross | null = findCross(one, weave, a, b);
      if (!cross || cross.rule.kind === "passes") continue;
      const pair: ILooseLapPair | undefined = listed.get(a * count + b);
      if (pair?.gone) continue;
      const least: number = pair
        ? Math.min(cross.near, readFoot(one, masses.length + a, b, before).length) / 2
        : cross.near;
      if (
        least > 0 &&
        meetPieces(before, after, groups[a], groups[b], least) !== null
      )
        return PASSED;
    }
  return 0;
}

/** What a step gets whose cords passed each other. Above 1 it is made anew. */
const PASSED: number = 2;
