import type { ILooseContact } from "./ILooseContact";
import type { ILooseRule } from "./ILooseRule";
import { prepareLayers } from "./prepareLayers";
import { prepareSides } from "./prepareSides";

/**
 * Find with which force two things push each other that overlap by a depth.
 *
 * Layers that lie on each other carry the same pressure, and their depths add up. So the
 * depth is a rising function of the pressure, straight between the rows of all layers, and
 * the pressure at a depth is found in one of its straight parts. What the pair gives beside
 * its layers follows the force alone, and each point takes its part of that force.
 *
 * Without a layer each side gives way with the force up to its greatest depth, and is firm
 * there. Where nobody tells which side gives way, both count alike.
 *
 * @param rule What gives way.
 * @param firm Metres for each newton that a firm surface gives, chosen by the steps.
 * @param contact Square metres over which both lie on each other there, and its part of all.
 * @param depth Metres by which both overlap, above 0.
 * @param prepared The layers as {@link prepareLayers} reads them, for a caller that asks for more than one depth.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation, whose
 *   pressure at a place follows from the depth there alone.
 * @reference [Simbody](https://github.com/simbody/simbody): splitting compliant contact
 *   depth between opposing surfaces according to their relative compliance
 */
export function pressMatter(
  { give, layers, sides, preparedLayers, preparedSides }: Pick<
    ILooseRule,
    "give" | "layers" | "sides" | "preparedLayers" | "preparedSides"
  >,
  firm: number,
  { area, part }: Pick<ILooseContact, "area" | "part">,
  depth: number,
  prepared?: ReturnType<typeof prepareLayers>,
): IPress {
  if (layers.length === 0) {
    if (give === null || (!preparedSides && !sides))
      return { force: depth / (give ?? firm), give: give ?? firm, first: depth / 2 };
    const { ends, compliances, firstCompliance, firstMost } =
      preparedSides ?? prepareSides(sides!);
    let from: number = 0;
    let low: number = 0;
    for (let i: number = 0; i < ends.length; ++i) {
      const end: number = ends[i]!;
      // What still gives way under more than this force.
      const own: number = compliances[i]! || firm;
      const nextLow: number = low + own * (end - from);
      if (depth <= nextLow) {
        const force: number = from + (depth - low) / own;
        return {
          force,
          give: own,
          first: Math.min(firstCompliance * force, firstMost),
        };
      }
      from = end;
      low = nextLow;
    }
  }
  if (area <= 0)
    return { force: 0, give: Infinity, first: depth / 2 };
  const own: number = (((give ?? 0) + firm) * area) / part;
  /** Metres that the first side gives beside its layer for each pascal. */
  const lean: number = ((sides?.[0].compliance ?? 0) * area) / part;
  const { pressures, leastFirst, leastSum, mostFirst, mostSum } = prepared ?? preparedLayers ?? prepareLayers(layers);
  const count: number = pressures.length;
  // Binary search for the first knot whose upper depth reaches `depth`, skipping
  // degenerate zero-width knots at `depth <= 0` just as the linear scan does.
  let lo: number = 0;
  let hi: number = count;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    const farMid: number = mostSum[mid]! + own * pressures[mid]!;
    if (depth > 0 ? farMid >= depth : farMid > 0) hi = mid;
    else lo = mid + 1;
  }
  while (lo < count) {
    const pressure: number = pressures[lo]!;
    const near: number = leastSum[lo]! + own * pressure;
    const far: number = mostSum[lo]! + own * pressure;
    const l0: number = leastFirst[lo]!;
    const m0: number = mostFirst[lo]!;
    // A layer may give way at one pressure from one depth to another.
    if (depth > near)
      return {
        force: pressure * area,
        give: depth / (pressure * area),
        first: lean * pressure + l0 + ((m0 - l0) * (depth - near)) / (far - near),
      };
    const from: number = lo === 0 ? 0 : pressures[lo - 1]!;
    const low: number = lo === 0 ? 0 : mostSum[lo - 1]! + own * from;
    const beforeFirst: number = lo === 0 ? 0 : mostFirst[lo - 1]!;
    if (near > low) {
      const share: number = (depth - low) / (near - low);
      const now: number = from + share * (pressure - from);
      return {
        force: now * area,
        give: (near - low) / ((pressure - from) * area),
        first: lean * now + beforeFirst + share * (l0 - beforeFirst),
      };
    }
    ++lo;
  }
  const from: number = count === 0 ? 0 : pressures[count - 1]!;
  const low: number = count === 0 ? 0 : mostSum[count - 1]! + own * from;
  const beforeFirst: number = count === 0 ? 0 : mostFirst[count - 1]!;
  const now: number = from + (depth - low) / own;
  return { force: now * area, give: own / area, first: lean * now + beforeFirst };
}

/** What two things do that overlap. */
interface IPress {
  /** Newtons with which both push each other at rest. */
  readonly force: number;

  /** Metres by which the next newton moves both on. */
  readonly give: number;

  /** Metres of the depth by which the first of both gives way. The push acts there. */
  readonly first: number;
}
