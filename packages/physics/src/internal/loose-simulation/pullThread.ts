import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThread } from "./ILooseThread";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IThreadScratch } from "./IThreadScratch";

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
  scratch?: IThreadScratch,
): Float64Array {
  const { length, places, before, lightness, forces } = sweep;
  const count: number = lengths.length;
  const square: number = length * length;
  let lags: Float64Array;
  let gives: Float64Array;
  let ways: Float64Array;
  let whole: Float64Array;
  let beside: Float64Array;
  let right: Float64Array;
  let rim: Float64Array;
  let pivots: Float64Array;
  let pulls: Float64Array;
  if (scratch !== undefined) {
    if (scratch.lags.length < count) {
      sweep.workspace?.doubles(11 * count);
      scratch.lags = new Float64Array(count);
      scratch.gives = new Float64Array(count);
      scratch.ways = new Float64Array(3 * count);
      scratch.whole = new Float64Array(count);
      scratch.beside = new Float64Array(count);
      scratch.right = new Float64Array(count);
      scratch.rim = new Float64Array(count);
      scratch.pivots = new Float64Array(count);
      scratch.pulls = new Float64Array(count);
    }
    ({ lags, gives, ways, whole, beside, right, rim, pivots, pulls } = scratch);
    rim.fill(0, 0, count);
    pivots.fill(0, 0, count);
    pulls.fill(0, 0, count);
  } else {
    sweep.workspace?.doubles(11 * count);
    lags = new Float64Array(count);
    gives = new Float64Array(count);
    ways = new Float64Array(3 * count);
    whole = new Float64Array(count);
    beside = new Float64Array(count);
    right = new Float64Array(count);
    rim = new Float64Array(count);
    pivots = new Float64Array(count);
    pulls = new Float64Array(count);
  }
  const invLen: number = settles ? 0 : 1 / length;
  sweep.workspace?.work.debit("operations", count);
  for (let edge: number = 0; edge < count; ++edge) {
    const lag: number = settles ? 0 : retardations[edge]! * invLen;
    lags[edge] = lag;
    gives[edge] = own[edge]! / (1 + lag);
  }
  const pointCount: number = points.length;
  function pointOf(edge: number): number {
    return first + points[edge % pointCount]!;
  }
  for (let edge: number = 0; edge < count; ++edge) {
    const pA: number = pointOf(edge);
    const pB: number = pointOf(edge + 1);
    const a: number = 3 * pA;
    const b: number = 3 * pB;
    const x: number = places[b]! - places[a]!;
    const y: number = places[b + 1]! - places[a + 1]!;
    const z: number = places[b + 2]! - places[a + 2]!;
    const size: number = Math.sqrt(x * x + y * y + z * z);
    const restLen: number = lengths[edge]!;
    const invRest: number = 1 / restLen;
    const w3: number = 3 * edge;
    if (size > 0) {
      const invSizeRest: number = invRest / size;
      ways[w3] = x * invSizeRest;
      ways[w3 + 1] = y * invSizeRest;
      ways[w3 + 2] = z * invSizeRest;
    } else {
      ways[w3] = 0;
      ways[w3 + 1] = 0;
      ways[w3 + 2] = 0;
    }
    const lag: number = lags[edge]!;
    let drift: number = 0;
    if (lag > 0) {
      drift =
        ways[w3]! * (places[b]! - before[b]! - places[a]! + before[a]!) +
        ways[w3 +
          1]! * (places[b +
          1]! - before[b +
          1]! - places[a +
          1]! +
          before[a +
          1]!) +
        ways[w3 +
          2]! * (places[b +
          2]! - before[b +
          2]! - places[a +
          2]! +
          before[a +
          2]!);
    }
    const prior: number = accum ? own[edge]! * accum[edge]! : 0;
    right[edge] =
      (size * invRest - 1 - wear[edge]! + lag * drift - prior) / (1 + lag);
    whole[edge] =
      gives[edge]! + (size > 0 ? square * (lightness[pA]! + lightness[pB]!) * invRest * invRest : 0);
  }
  for (let edge: number = 0; edge < count; ++edge) {
    const next: number = 3 * ((edge + 1) % count);
    if (edge + 1 === count && !closed) break;
    const w3: number = 3 * edge;
    beside[edge] =
      -square * lightness[pointOf(edge + 1)]! * (ways[w3]! * ways[next]! +
      ways[w3 + 1]! * ways[next + 1]! +
      ways[w3 + 2]! * ways[next + 2]!);
  }

  // Of a closed one the last edge stands at the rim of all others.
  const main: number = closed ? count - 1 : count;
  const last: number = count - 1;
  if (closed) {
    rim[0] = beside[last]!;
    rim[main - 1]! += beside[main - 1]!;
  }
  const start: number = whole[last]!;
  for (let edge: number = 0; edge < main; ++edge) {
    const pivot: number = whole[edge]!;
    const restLen: number = lengths[edge]!;
    const alone: number = gives[edge]! +
      (square *
      (lightness[pointOf(edge)]! +
      lightness[pointOf(edge + 1)]!)) / (restLen *
      restLen);
    // Dividing by the square of a short length can overflow, and such a pivot solves nothing.
    const firm: boolean = pivot > LEAST * alone;
    if (!firm) continue;
    pivots[edge] = pivot;
    if (edge + 1 < main) {
      const share: number = beside[edge]! / pivot;
      whole[edge + 1]! -= share * beside[edge]!;
      right[edge + 1]! -= share * right[edge]!;
      rim[edge + 1]! -= share * rim[edge]!;
    }
    if (closed) {
      whole[last]! -= (rim[edge]! * rim[edge]!) / pivot;
      right[last]! -= (rim[edge]! * right[edge]!) / pivot;
    }
  }
  if (closed)
    pulls[last] =
      whole[last]! > LEAST * start ? right[last]! / whole[last]! : 0;
  for (let edge: number = main - 1; edge >= 0; --edge)
    if (pivots[edge]! > 0)
      pulls[edge] = (right[edge]! -
      (edge + 1 < main ? beside[edge]! * pulls[edge + 1]! : 0) -
      (closed ? rim[edge]! * pulls[last]! : 0)) / pivots[edge]!;

  for (let edge: number = 0; edge < count; ++edge) {
    const delta: number = pulls[edge]!;
    if (accum) accum[edge]! += delta;
    if (delta === 0) continue;
    const w3: number = 3 * edge;
    const wx: number = ways[w3]!;
    const wy: number = ways[w3 + 1]!;
    const wz: number = ways[w3 + 2]!;
    const pA: number = pointOf(edge);
    const pB: number = pointOf(edge + 1);
    const scaleA: number = square * lightness[pA]!;
    const scaleB: number = square * lightness[pB]!;
    const fx: number = delta * wx;
    const fy: number = delta * wy;
    const fz: number = delta * wz;
    const a3: number = 3 * pA;
    const b3: number = 3 * pB;
    forces[a3]! += fx;
    forces[a3 + 1]! += fy;
    forces[a3 + 2]! += fz;
    forces[b3]! -= fx;
    forces[b3 + 1]! -= fy;
    forces[b3 + 2]! -= fz;
    if (scaleA !== 0) {
      places[a3]! += scaleA * fx;
      places[a3 + 1]! += scaleA * fy;
      places[a3 + 2]! += scaleA * fz;
    }
    if (scaleB !== 0) {
      places[b3]! -= scaleB * fx;
      places[b3 + 1]! -= scaleB * fy;
      places[b3 + 2]! -= scaleB * fz;
    }
  }
  return accum ?? (scratch !== undefined ? pulls.slice(0, count) : pulls);
}
