import { AutoMovieGeometryDisjointSetOperations as Sets } from "@automovie/geometry";

import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import { differentiateGarmentPair } from "../garment-barrier/differentiateGarmentPair";
import { readGarmentPair } from "../garment-barrier/readGarmentPair";

/**
 * Once penalty descent stalls, project the joined seam onto the active
 * separating half-spaces. Move a whole stitch component together, sharing
 * each correction equally if both sides are free. Keep half the current
 * clearance surplus. This is one proposal only. The caller must certify
 * the entire sweep again, including contacts outside the active set.
 */
export function projectGarmentSeams(
  contacts: IGarmentContacts,
  stitches: readonly (readonly [number, number])[],
  target: Float64Array,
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
  const normal = gradient.subarray(6);
  let changed = false;
  for (const { edges, vertices, type, offset } of contacts.collect()) {
    if (!vertices.some((i) => groups.has(i))) continue;
    readGarmentPair(edges, vertices, contacts.positions, pose);
    differentiateGarmentPair(edges, type, pose, gradient, null);
    const norm = Math.hypot(normal[0]!, normal[1]!, normal[2]!);
    if (!(norm > 0)) continue;
    for (let k = 0; k < 3; ++k) normal[k]! /= norm;
    const split = edges ? 2 : 1;
    let closest = Infinity;
    for (let i = 0; i < split; ++i)
      for (let j = split; j < 4; ++j)
        closest = Math.min(closest, distance(vertices[i]!, vertices[j]!, contacts.positions));
    if (!(closest > offset)) continue;
    for (let i = 0; i < split; ++i)
      for (let j = split; j < 4; ++j) {
        const a = vertices[i]!, b = vertices[j]!;
        const first = groups.get(a), second = groups.get(b);
        if (first === second) continue;
        const deficit = (closest + offset) / 2 - distance(a, b, target);
        if (!(deficit > 0)) continue;
        const shift = first && second ? deficit / 2 : deficit;
        if (first) move(first, shift);
        if (second) move(second, -shift);
        changed = true;
      }
  }
  return changed;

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
