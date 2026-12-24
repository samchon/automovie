import type { GarmentPairVisitor } from "./GarmentPairVisitor";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { readGarmentPair } from "./readGarmentPair";

/**
 * Keep the pairs that lie close to contact range, so that a query of a slowly
 * moving cloth need not search its surroundings again.
 *
 * Verlet's neighbour list, Physical Review 159 (1967), 98, "Computer
 * 'Experiments' on Classical Fluids": a list taken with a margin stays complete
 * until something has moved through the margin. Each query narrows the list by how
 * far the pair's own vertices have come, since a pair closes by no more than its
 * two features travel. libuipc 60ff5bae (Apache-2.0),
 * `src/backends/cuda/utils/distance/swept_lower_bound.h`, rejects a moving pair by
 * the same bound, and `apps/tests/backends/cuda/swept_lower_bound_f32_certain.cu`
 * tests it.
 */
export function prepareGarmentNearPairs(props: {
  /** Number of cloth particles. Every later vertex stands still. */
  count: number;
  positions: Float64Array;
  steps: Float64Array;
  activation: number;
  /** Visit every pair at `positions` whose boxes meet once both grow by the margin. */
  enumerate: (accept: GarmentPairVisitor, margin: number) => void;
}): {
  /**
   * Visit every pair that enters contact range at `positions`, or on the way along
   * the given part of `steps`. Return the part of the way that the visit covers,
   * negative when it covers nothing. A visit that may stay partial covers less
   * instead of nothing where the cloth leaves the margin on the way.
   */
  visit: (
    sweep: boolean,
    accept: GarmentPairVisitor,
    limit: number,
    partial: boolean,
  ) => number;
} {
  const { count, positions, steps, activation, enumerate } = props;
  const size: number = 3 * count;
  /** Where the particles stood when the pairs were listed, and at the last still visit. */
  const origin: Float64Array = new Float64Array(size);
  const last: Float64Array = new Float64Array(size);
  /** How far each vertex lies from its origin during the visit, zero for a still one. */
  const travels: Float64Array = new Float64Array(positions.length / 3);
  let capacity: number = 1024;
  let kinds: Uint8Array = new Uint8Array(capacity);
  let vertices: Int32Array = new Int32Array(4 * capacity);
  let offsets: Float64Array = new Float64Array(capacity);
  let parallels: Float64Array = new Float64Array(capacity);
  /** Distance of each pair to contact range at the origin. */
  let gaps: Float64Array = new Float64Array(capacity);
  let length: number = 0;
  let listed: boolean = false;
  let visited: boolean = false;
  const pair: [number, number, number, number] = [0, 0, 0, 0];
  const pose: Float64Array = new Float64Array(9);

  /** The part of the way on which every particle stays within the margin, negative when one is already out. */
  const cover = (limit: number): number => {
    let share: number = limit;
    for (let i: number = 0; i < size; i += 3) {
      const x: number = positions[i]! - origin[i]!;
      const y: number = positions[i + 1]! - origin[i + 1]!;
      const z: number = positions[i + 2]! - origin[i + 2]!;
      const room: number = MARGIN * MARGIN - (x * x + y * y + z * z);
      if (room < 0) return -1;
      if (share <= 0) continue;
      const dx: number = steps[i]!;
      const dy: number = steps[i + 1]!;
      const dz: number = steps[i + 2]!;
      const square: number = dx * dx + dy * dy + dz * dz;
      const along: number = x * dx + y * dy + z * dz;
      if (square * share * share + 2 * along * share <= room) continue;
      share = room / (along + Math.sqrt(along * along + square * room));
    }
    return share;
  };
  /** Write how far each particle gets from its origin, at the start or at the end of the way. */
  const measure = (share: number): void => {
    for (let v: number = 0; v < count; ++v) {
      const i: number = 3 * v;
      const x: number = positions[i]! - origin[i]!;
      const y: number = positions[i + 1]! - origin[i + 1]!;
      const z: number = positions[i + 2]! - origin[i + 2]!;
      let square: number = x * x + y * y + z * z;
      if (share > 0) {
        const ex: number = x + share * steps[i]!;
        const ey: number = y + share * steps[i + 1]!;
        const ez: number = z + share * steps[i + 2]!;
        square = Math.max(square, ex * ex + ey * ey + ez * ez);
      }
      // Rounding may not shorten a travel.
      travels[v] = Math.sqrt(square) * (1 + 1e-12) + 1e-14;
    }
  };
  const keep: GarmentPairVisitor = (edges, a, b, c, d, offset, parallel) => {
    pair[0] = a;
    pair[1] = b;
    pair[2] = c;
    pair[3] = d;
    readGarmentPair(edges, pair, positions, pose);
    const distance: number = Math.sqrt(
      measureGarmentPair(edges, classifyGarmentPair(edges, pose), pose),
    );
    const gap: number = distance - offset - activation;
    // Both features approach each other only when both belong to the cloth.
    if (gap > (a < count && c < count ? 2 : 1) * MARGIN) return;
    if (length === capacity) grow();
    const at: number = 4 * length;
    kinds[length] = edges ? 1 : 0;
    vertices[at] = a;
    vertices[at + 1] = b;
    vertices[at + 2] = c;
    vertices[at + 3] = d;
    offsets[length] = offset;
    parallels[length] = parallel;
    gaps[length++] = gap;
  };
  const list = (): void => {
    length = 0;
    listed = true;
    origin.set(positions.subarray(0, size));
    enumerate(keep, MARGIN);
  };
  /** Whether every particle's way takes at most half the margin, so that a new list outlives it. */
  const fits = (limit: number): boolean => {
    const most: number = MARGIN / (2 * limit);
    for (let i: number = 0; i < size; i += 3)
      if (
        steps[i]! * steps[i]! + steps[i +
        1]! * steps[i +
        1]! + steps[i +
        2]! * steps[i +
        2]! >
        most * most
      )
        return false;
    return true;
  };
  /** Whether the cloth has moved less than the margin since the last still visit. */
  const calm = (): boolean => {
    let still: boolean = visited;
    for (let i: number = 0; still && i < size; i += 3)
      still = (positions[i]! -
        last[i]!) ** 2 + (positions[i +
        1]! -
        last[i +
        1]!) ** 2 +
        (positions[i + 2]! - last[i + 2]!) ** 2 <= MARGIN * MARGIN;
    last.set(positions.subarray(0, size));
    visited = true;
    return still;
  };

  return {
    visit: (sweep, accept, limit, partial): number => {
      const way: number = sweep ? limit : 0;
      let share: number = listed ? cover(way) : -1;
      // A list is worth its price only for a cloth that stays near its origin.
      const slow: boolean = sweep ? share < way && fits(way) : calm() && share < 0;
      if (slow) {
        list();
        share = way;
      }
      if (share < 0 || (share < way && !(partial && share > 0))) return -1;
      measure(share);
      for (let i: number = 0; i < length; ++i) {
        const at: number = 4 * i;
        const a: number = vertices[at]!;
        const b: number = vertices[at + 1]!;
        const c: number = vertices[at + 2]!;
        const d: number = vertices[at + 3]!;
        const edges: boolean = kinds[i] === 1;
        const ta: number = travels[a]!;
        const tb: number = travels[b]!;
        const tc: number = travels[c]!;
        const td: number = travels[d]!;
        const second: number = tc > td ? tc : td;
        const closing: number = edges
          ? (ta > tb ? ta : tb) + second
          : ta + (tb > second ? tb : second);
        if (gaps[i]! <= closing)
          accept(edges, a, b, c, d, offsets[i]!, parallels[i]!);
      }
      return share;
    },
  };

  function grow(): void {
    capacity *= 2;
    const wider = (values: Float64Array): Float64Array => {
      const next: Float64Array = new Float64Array(capacity);
      next.set(values);
      return next;
    };
    const nextKinds: Uint8Array = new Uint8Array(capacity);
    nextKinds.set(kinds);
    kinds = nextKinds;
    const nextVertices: Int32Array = new Int32Array(4 * capacity);
    nextVertices.set(vertices);
    vertices = nextVertices;
    offsets = wider(offsets);
    parallels = wider(parallels);
    gaps = wider(gaps);
  }
}

/**
 * Metres that a particle may move before the pairs are enumerated again. It
 * changes the cost only, never the pairs: a wider margin lists more of them, a
 * narrower one enumerates more often.
 */
const MARGIN: number = 0.008;
