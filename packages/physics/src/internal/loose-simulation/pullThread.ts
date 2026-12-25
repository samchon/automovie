import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThread } from "./ILooseThread";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";

/** Share of its number on the diagonal below which what is left of an edge is rounding. */
const LEAST: number = 1 / 1_073_741_824;

/**
 * Bring all edges of a thread of a sheet to their lengths at once.
 *
 * Each edge shares a point with the next one, so a pass from end to end solves all of them together. A
 * thread that goes around closes with one more unknown. An edge that follows from the others, as between two
 * points that something leads, pulls nothing.
 *
 * @param first Number of the first point of the sheet among all points.
 * @param matter What each edge is made of. One that cannot be stretched gives nothing.
 * @returns Newton metres of each edge, positive for one that pulls.
 * @reference Baraff, Linear-time dynamics using Lagrange multipliers, SIGGRAPH 1996: the conditions of a chain in one pass.
 * @reference Macklin, Müller and Chentanez, XPBD, MIG 2016: a condition with a give and a damping in one step.
 */
export function pullThread(
  sweep: ILooseSweep,
  { points, lengths, closed }: ILooseThread,
  first: number,
  { gives: own, retardations, wear }: ILooseThreadMatter,
  accum?: Float64Array,
  settles: boolean = false,
): Float64Array {
  const { length, places, before, lightness, forces } = sweep;
  const count: number = lengths.length;
  const square: number = length * length;
  /** Share by which the stress of each edge runs ahead of its strain. */
  const lags: Float64Array = settles
    ? new Float64Array(count)
    : retardations.map((seconds) => seconds / length);
  // Each condition is divided by what its force counts for in it, so that the ones of two edges stay alike.
  const gives: Float64Array = own.map((give, edge) => give / (1 + lags[edge]!));
  const ways: Float64Array = new Float64Array(3 * count);
  const [whole, beside, right, rim, pivots]: readonly Float64Array[] = Array.from(
    { length: 5 },
    () => new Float64Array(count),
  );
  function pointOf(edge: number): number {
    return first + points[edge % points.length];
  }
  for (let edge: number = 0; edge < count; ++edge) {
    const a: number = 3 * pointOf(edge);
    const b: number = 3 * pointOf(edge + 1);
    const x: number = places[b] - places[a];
    const y: number = places[b + 1] - places[a + 1];
    const z: number = places[b + 2] - places[a + 2];
    const size: number = Math.sqrt(x * x + y * y + z * z);
    if (size > 0) {
      ways[3 * edge] = x / size / lengths[edge];
      ways[3 * edge + 1] = y / size / lengths[edge];
      ways[3 * edge + 2] = z / size / lengths[edge];
    }
    let drift: number = 0;
    for (let axis: number = 0; axis < 3; ++axis)
      drift += ways[3 * edge +
      axis] * (places[b +
      axis] - before[b +
      axis] - places[a +
      axis] +
      before[a +
      axis]);
    const prior: number = accum ? own[edge]! * accum[edge]! : 0;
    right[edge] =
      (size / lengths[edge]! - 1 - wear[edge]! + lags[edge]! * drift - prior) / (1 + lags[edge]!);
    whole[edge] =
      gives[edge] + (size > 0 ? (square * (lightness[a / 3] + lightness[b / 3])) / (lengths[edge] * lengths[edge]) : 0);
  }
  for (let edge: number = 0; edge < count; ++edge) {
    const next: number = 3 * ((edge + 1) % count);
    if (edge + 1 === count && !closed) break;
    beside[edge] =
      -square * lightness[pointOf(edge + 1)] * (ways[3 *
      edge] * ways[next] +
      ways[3 * edge +
      1] * ways[next +
      1] +
      ways[3 * edge +
      2] * ways[next +
      2]);
  }

  // Of a closed one the last edge stands at the rim of all others.
  const main: number = closed ? count - 1 : count;
  const last: number = count - 1;
  if (closed) {
    rim[0] = beside[last];
    rim[main - 1] += beside[main - 1];
  }
  const start: number = whole[last];
  for (let edge: number = 0; edge < main; ++edge) {
    const pivot: number = whole[edge];
    const alone: number = gives[edge] +
      (square *
      (lightness[pointOf(edge)] +
      lightness[pointOf(edge + 1)])) / (lengths[edge] *
      lengths[edge]);
    if (!(pivot > LEAST * alone)) continue;
    pivots[edge] = pivot;
    if (edge + 1 < main) {
      const share: number = beside[edge] / pivot;
      whole[edge + 1] -= share * beside[edge];
      right[edge + 1] -= share * right[edge];
      rim[edge + 1] -= share * rim[edge];
    }
    if (closed) {
      whole[last] -= (rim[edge] * rim[edge]) / pivot;
      right[last] -= (rim[edge] * right[edge]) / pivot;
    }
  }
  const pulls: Float64Array = new Float64Array(count);
  if (closed)
    pulls[last] = whole[last] > LEAST * start ? right[last] / whole[last] : 0;
  for (let edge: number = main - 1; edge >= 0; --edge)
    if (pivots[edge] > 0)
      pulls[edge] = (right[edge] -
      (edge + 1 < main ? beside[edge] * pulls[edge + 1] : 0) -
      (closed ? rim[edge] * pulls[last] : 0)) / pivots[edge];

  for (let edge: number = 0; edge < count; ++edge) {
    const delta: number = pulls[edge]!;
    if (accum) accum[edge]! += delta;
    for (let side: number = 0; side < 2; ++side) {
      const point: number = pointOf(edge + side);
      const pull: number = side === 0 ? delta : -delta;
      const scale: number = square * lightness[point]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        const force: number = pull * ways[3 * edge + axis]!;
        forces[3 * point + axis]! += force;
        places[3 * point + axis]! += scale * force;
      }
    }
  }
  return accum ?? pulls;
}
