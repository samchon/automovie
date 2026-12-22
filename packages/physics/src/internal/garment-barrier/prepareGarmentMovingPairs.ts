import type { GarmentPairVisitor } from "./GarmentPairVisitor";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { readGarmentPair } from "./readGarmentPair";

/**
 * Metres, and share of its way, that a vertex may leave its expected way by before the
 * pairs are enumerated again. They change the cost only, never the pairs.
 */
const MARGIN: number = 0.004;
const DOUBT: number = 0.25;

/**
 * Keep the pairs that can meet while cloth and surfaces travel together.
 *
 * Each vertex gets a box around its whole way, and two features whose boxes stay
 * apart cannot meet while every vertex remains in its box. The list therefore serves
 * all queries of one step. Each query narrows it: a pair closes by no more than its
 * vertices move beside each other, however far they move together. libuipc 60ff5bae
 * (Apache-2.0), `src/backends/cuda/utils/distance/swept_lower_bound.h`, rejects a
 * moving pair by the same relative motion, and
 * `apps/tests/backends/cuda/swept_lower_bound_f32_certain.cu` tests it.
 */
export function prepareGarmentMovingPairs(props: {
  positions: Float64Array;
  steps: Float64Array;
  activation: number;
  /** Visit every pair of features whose vertices' boxes meet within contact range. */
  enumerate: (accept: GarmentPairVisitor, low: Float64Array, high: Float64Array) => void;
}): {
  /** Visit every pair that can enter contact range at `positions` or along `steps`. */
  visit: (accept: GarmentPairVisitor) => void;
} {
  const { positions, steps, activation, enumerate } = props;
  const size: number = positions.length;
  const low: Float64Array = new Float64Array(size);
  const high: Float64Array = new Float64Array(size);
  /** Where the vertices stood when the pairs were listed. */
  const origin: Float64Array = new Float64Array(size);
  /** How far each vertex has come from there at both ends of the way. */
  const start: Float64Array = new Float64Array(size);
  const end: Float64Array = new Float64Array(size);
  let capacity: number = 4096;
  let kinds: Uint8Array = new Uint8Array(capacity);
  let vertices: Int32Array = new Int32Array(4 * capacity);
  let offsets: Float64Array = new Float64Array(capacity);
  let parallels: Float64Array = new Float64Array(capacity);
  /** Distance of each pair to contact range at the origin. */
  let gaps: Float64Array = new Float64Array(capacity);
  let length: number = 0;
  let listed: boolean = false;
  const pair: [number, number, number, number] = [0, 0, 0, 0];
  const pose: Float64Array = new Float64Array(9);

  /** The farthest that a vertex can be from another one's motion within their boxes. */
  const drift = (a: number, b: number): number => {
    let sum: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const i: number = 3 * a + k;
      const j: number = 3 * b + k;
      const more: number = high[i]! - origin[i]! - low[j]! + origin[j]!;
      const less: number = high[j]! - origin[j]! - low[i]! + origin[i]!;
      const most: number = more > less ? more : less;
      sum += most * most;
    }
    return sum;
  };
  /** How far a vertex moves beside another one, squared, at the worse end of the way. */
  const slip = (a: number, b: number): number => {
    const i: number = 3 * a;
    const j: number = 3 * b;
    const x: number = start[i]! - start[j]!;
    const y: number = start[i + 1]! - start[j + 1]!;
    const z: number = start[i + 2]! - start[j + 2]!;
    const u: number = end[i]! - end[j]!;
    const v: number = end[i + 1]! - end[j + 1]!;
    const w: number = end[i + 2]! - end[j + 2]!;
    const first: number = x * x + y * y + z * z;
    const second: number = u * u + v * v + w * w;
    return first > second ? first : second;
  };
  /** Whether a pair can close the given gap, by the relative motion that `far` bounds. */
  const closes = (
    far: (a: number, b: number) => number, edges: boolean,
    a: number, b: number, c: number, d: number, gap: number,
  ): boolean => {
    // Rounding may not hide a contact.
    const room: number = gap - 1e-12;
    if (room <= 0) return true;
    const second: number = Math.max(far(c, a), far(d, a));
    if (!edges) return Math.max(second, far(b, a)) >= room * room;
    return Math.sqrt(second) + Math.sqrt(far(b, a)) >= room;
  };
  const keep: GarmentPairVisitor = (edges, a, b, c, d, offset, parallel) => {
    pair[0] = a;
    pair[1] = b;
    pair[2] = c;
    pair[3] = d;
    readGarmentPair(edges, pair, positions, pose);
    const gap: number = Math.sqrt(measureGarmentPair(edges, classifyGarmentPair(edges, pose), pose)) -
      offset - activation;
    if (!closes(drift, edges, a, b, c, d, gap)) return;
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
  /** Whether the whole way of every vertex stays in its box. */
  const covers = (): boolean => {
    for (let i: number = 0; i < size; ++i) {
      const from: number = positions[i]!;
      const to: number = from + steps[i]!;
      if (from < low[i]! || from > high[i]! || to < low[i]! || to > high[i]!) return false;
    }
    return true;
  };

  return {
    visit: (accept): void => {
      if (!listed || !covers()) {
        for (let i: number = 0; i < size; ++i) {
          const from: number = positions[i]!;
          const to: number = from + steps[i]!;
          const room: number = MARGIN + DOUBT * Math.abs(steps[i]!);
          low[i] = Math.min(from, to) - room;
          high[i] = Math.max(from, to) + room;
        }
        origin.set(positions);
        length = 0;
        listed = true;
        enumerate(keep, low, high);
      }
      for (let i: number = 0; i < size; ++i) {
        start[i] = positions[i]! - origin[i]!;
        end[i] = start[i]! + steps[i]!;
      }
      for (let i: number = 0; i < length; ++i) {
        const at: number = 4 * i;
        const a: number = vertices[at]!;
        const b: number = vertices[at + 1]!;
        const c: number = vertices[at + 2]!;
        const d: number = vertices[at + 3]!;
        const edges: boolean = kinds[i] === 1;
        if (closes(slip, edges, a, b, c, d, gaps[i]!)) accept(edges, a, b, c, d, offsets[i]!, parallels[i]!);
      }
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
