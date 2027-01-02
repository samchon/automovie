import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

/**
 * Prepare to tell when nothing can bear a sheet any more, so that it falls for ever.
 *
 * At rest something bears each of its parts, and no place of a part is farther from the middle of its mass than its longest
 * way goes. The middle itself falls straight down, but for the way that it already has aside. So a solid that lies outside of
 * the column below that middle never bears it. The way of a part is told by its flat length, since what is folded now may
 * open on its way down.
 *
 * @param sheet Its triangles, and their shape without strain.
 * @param nodes Number of the place of each point.
 * @param weights Kilograms at each place, 0 for one that does not move.
 * @param links What else ties places, with the most metres between them.
 * @param gravity Metres per second squared, not nothing.
 * @returns Whether no part can come to lie on a solid, by the places, their speeds, six numbers for the box of each solid and
 *   the metres within which a solid bears.
 */
export function prepareSheetFall(
  { triangles, flat, rest }: Pick<IAutoMovieRigLooseSheet, "triangles" | "flat" | "rest">,
  nodes: ArrayLike<number>,
  weights: Float64Array,
  links: readonly { readonly a: number; readonly b: number; readonly long: number }[],
  gravity: readonly [number, number, number],
): (
  places: Float64Array,
  speeds: Float64Array,
  boxes: Float64Array,
  near: number,
) => boolean {
  // An anchored component rules out free fall before any shortest paths are needed.
  if (weights.some((weight) => weight === 0)) return () => false;
  const pull: number = longOf(...gravity);
  const [dx, dy, dz]: readonly number[] = gravity.map((value) => value / pull);
  const nodeCount: number = weights.length;
  // Deduplicate undirected edges (min, max), keeping the smaller rest length for conservative stretch and shortest paths.
  const edgeMap: Map<number, number> = new Map();
  const sides: { a: number; b: number; long: number }[] = [];
  function addSide(u: number, v: number, long: number): void {
    if (u === v) return;
    const lo: number = u < v ? u : v;
    const hi: number = u < v ? v : u;
    const key: number = lo * nodeCount + hi;
    const existing: number | undefined = edgeMap.get(key);
    if (existing !== undefined) {
      if (long < sides[existing]!.long) sides[existing]!.long = long;
      return;
    }
    edgeMap.set(key, sides.length);
    sides.push({ a: lo, b: hi, long });
  }
  for (let corner: number = 0; corner < triangles.length; ++corner) {
    const point: number = triangles[corner]!;
    const next: number = corner % 3 === 2 ? corner - 2 : corner + 1;
    const other: number = triangles[next]!;
    const p: number = 3 * point;
    const q: number = 3 * other;
    const long: number = flat
      ? longOf(flat[2 * corner]! - flat[2 * next]!, flat[2 * corner + 1]! - flat[2 * next + 1]!, 0)
      : longOf(rest[p]! - rest[q]!, rest[p + 1]! - rest[q + 1]!, rest[p + 2]! - rest[q + 2]!);
    addSide(nodes[point]!, nodes[other]!, long);
  }
  for (let i: number = 0; i < links.length; ++i) {
    const { a, b, long } = links[i]!;
    addSide(a, b, long);
  }
  const neighborLists: number[][] = Array.from({ length: nodeCount }, () => []);
  const lengthLists: number[][] = Array.from({ length: nodeCount }, () => []);
  for (let i: number = 0; i < sides.length; ++i) {
    const { a, b, long } = sides[i]!;
    neighborLists[a]!.push(b);
    lengthLists[a]!.push(long);
    neighborLists[b]!.push(a);
    lengthLists[b]!.push(long);
  }
  /** The places of each part, and the longest way between two of them. */
  const parts: { readonly own: readonly number[]; readonly reach: number }[] = [];
  const ways: Float64Array = new Float64Array(nodeCount).fill(Infinity);
  const known: Uint8Array = new Uint8Array(nodeCount);
  const heap = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<{ readonly node: number; readonly distance: number }>(
    (a, b) => a.distance < b.distance || (a.distance === b.distance && a.node < b.node),
  );
  for (let first: number = 0; first < nodeCount; ++first) {
    if (known[first]) continue;
    ways[first] = 0;
    heap.push({ node: first, distance: 0 });
    const own: number[] = [];
    let reach: number = 0;
    while (heap.size() > 0) {
      const { node, distance } = heap.pop();
      if (known[node]) continue;
      known[node] = 1;
      own.push(node);
      // From one place over the first to another.
      reach = Math.max(reach, 2 * distance);
      const neighbors: readonly number[] = neighborLists[node]!;
      const edgeLens: readonly number[] = lengthLists[node]!;
      for (let i: number = 0; i < neighbors.length; ++i) {
        const target: number = neighbors[i]!;
        if (known[target]) continue;
        const cand: number = distance + edgeLens[i]!;
        if (cand < ways[target]!) {
          ways[target] = cand;
          heap.push({ node: target, distance: cand });
        }
      }
    }
    own.sort((a, b) => a - b);
    parts.push({ own, reach });
  }
  return (places, speeds, boxes, near) => {
    let stretch: number = 1;
    for (const { a, b, long } of sides) {
      const [p, q]: [number, number] = [3 * a, 3 * b];
      const now: number = longOf(
        places[p]! - places[q]!,
        places[p + 1]! - places[q + 1]!,
        places[p + 2]! - places[q + 2]!,
      );
      if (long > 0) stretch = Math.max(stretch, now / long);
    }
    return parts.every(({ own, reach }) => {
      const far: number = stretch * reach + near;
      const [cx, cy, cz]: readonly number[] = meanOf(own, places);
      const [vx, vy, vz]: readonly number[] = meanOf(own, speeds);
      const falls: number = vx! * dx! + vy! * dy! + vz! * dz!;
      const aside: number = longOf(vx! - falls * dx!, vy! - falls * dy!, vz! - falls * dz!);
      const rises: number = Math.max(0, -falls);
      for (let at: number = 0; at < boxes.length; at += 6) {
        const [x, y, z]: readonly number[] = [cx, cy, cz].map((value, axis) => (boxes[at + axis]! + boxes[at + 3 + axis]!) / 2 - value!);
        const [wide, high, deep]: readonly number[] = [0, 1, 2].map((axis) => (boxes[at + 3 + axis]! - boxes[at + axis]!) / 2);
        const below: number = x! * dx! + y! * dy! + z! * dz!;
        const lowest: number = below + Math.abs(dx!) * wide! + Math.abs(dy!) * high! + Math.abs(dz!) * deep!;
        if (lowest < -far) continue;
        // Until the last place of the part has passed the solid.
        const lasts: number = (rises + Math.sqrt(rises * rises + 2 * pull * (lowest + far))) / pull;
        const beside: number = longOf(x! - below * dx!, y! - below * dy!, z! - below * dz!) - longOf(wide!, high!, deep!);
        // A solid without an end has no middle, so nothing proves that the part passes beside it.
        const passes: boolean = beside > far + aside * lasts;
        if (!passes) return false;
      }
      return true;
    });
  };

  /** The middle of three numbers for each place, by the mass there. */
  function meanOf(
    own: readonly number[],
    values: Float64Array,
  ): readonly number[] {
    const sum: [number, number, number] = [0, 0, 0];
    let mass: number = 0;
    for (const node of own) {
      mass += weights[node]!;
      for (let axis: number = 0; axis < 3; ++axis)
        sum[axis]! += weights[node]! * values[3 * node +
        axis]!;
    }
    return sum.map((value) => value / mass);
  }
}

function longOf(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}
