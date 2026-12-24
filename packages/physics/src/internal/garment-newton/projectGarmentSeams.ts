import { AutoMovieGeometryDisjointSetOperations as Sets } from "@automovie/geometry";

import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import { differentiateGarmentPair } from "../garment-barrier/differentiateGarmentPair";
import { readGarmentPair } from "../garment-barrier/readGarmentPair";

/**
 * Once penalty descent stalls, project the joined seam onto the active
 * separating half-spaces. Move a whole stitch component together, sharing
 * each correction equally if both sides are free. Aim for half the current
 * clearance surplus and require positive slack on every plane. The caller must certify
 * the entire sweep again, including contacts outside the active set.
 */
export function projectGarmentSeams(
  contacts: IGarmentContacts,
  stitches: readonly (readonly [number, number])[],
  target: Float64Array,
  passes: number,
): boolean {
  const parent = Sets.createDisjointSet(target.length / 3);
  for (const [a, b] of stitches) Sets.joinDisjointSet(parent, a, b);
  const groups = new Map<number, number[]>();
  for (const pair of stitches)
    for (const i of pair) {
      if (groups.has(i)) continue;
      const root = Sets.findDisjointSet(parent, i);
      const group = groups.get(root) ?? [root];
      if (root !== i) group.push(i);
      groups.set(root, group);
      groups.set(i, group);
    }
  const pose = new Float64Array(9);
  const gradient = new Float64Array(9);
  const diffScratch = new Float64Array(18);
  const normal = gradient.subarray(6);
  const rows: ISeparation[] = [];
  for (const { edges, vertices, type, offset } of contacts.collect()) {
    if (!vertices.some((i) => groups.has(i))) continue;
    readGarmentPair(edges, vertices, contacts.positions, pose);
    differentiateGarmentPair(edges, type, pose, gradient, null, diffScratch);
    const norm = Math.hypot(normal[0]!, normal[1]!, normal[2]!);
    if (norm <= 0) continue;
    for (let k = 0; k < 3; ++k) normal[k]! /= norm;
    const split = edges ? 2 : 1;
    let closest = Infinity;
    for (let i = 0; i < split; ++i)
      for (let j = split; j < 4; ++j)
        closest =
          Math.min(closest, distance(vertices[i]!, vertices[j]!, contacts.positions));
    if (closest <= offset) continue;
    const direction = normal.slice();
    for (let i = 0; i < split; ++i)
      for (let j = split; j < 4; ++j) {
        const a = vertices[i]!, b = vertices[j]!;
        const first = groups.get(a), second = groups.get(b);
        if (first === second) continue;
        rows.push({
          a,
          b,
          first,
          second,
          normal: direction,
          offset,
          goal: (closest + offset) / 2,
          load: 0,
        });
      }
  }
  // Project onto the intersection by replacing each nonnegative normal
  // load in turn. Its squared gradient is one per moving stitch group.
  // A later correction can violate an earlier plane, so check the entire
  // set before proposing the welded target for swept certification.
  for (let pass = 0; pass < passes; ++pass) {
    let changed = false;
    for (const row of rows) {
      normal.set(row.normal);
      const deficit = row.goal - distance(row.a, row.b, target);
      const next = Math.max(
        0,
        row.load + deficit / (row.first && row.second ? 2 : 1),
      );
      const shift = next - row.load;
      if (!shift) continue;
      row.load = next;
      if (row.first) move(row.first, shift);
      if (row.second) move(row.second, -shift);
      changed = true;
    }
    if (!changed) return false;
    if (rows.every((row) => {
      normal.set(row.normal);
      return distance(row.a, row.b, target) > row.offset;
    })) return true;
  }
  return false;

  function distance(a: number, b: number, cloth: Float64Array): number {
    const x = 3 * a < cloth.length ? cloth : contacts.positions;
    const y = 3 * b < cloth.length ? cloth : contacts.positions;
    let sum = 0;
    for (let k = 0; k < 3; ++k)
      sum += normal[k]! * (x[3 * a + k]! - y[3 * b + k]!);
    return sum;
  }
  function move(group: number[], amount: number): void {
    for (const i of group)
      for (let k = 0; k < 3; ++k) target[3 * i + k]! += amount * normal[k]!;
  }
}

interface ISeparation {
  readonly a: number;
  readonly b: number;
  readonly first?: number[];
  readonly second?: number[];
  readonly normal: Float64Array;
  readonly offset: number;
  readonly goal: number;
  load: number;
}
