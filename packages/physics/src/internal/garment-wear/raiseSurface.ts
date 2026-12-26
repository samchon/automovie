import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { surfaceFault } from "../clearance/surfaceFault";
import type { IGarmentObstacle } from "./IGarmentObstacle";

/**
 * Move a surface outward, so that what touches it keeps a distance from where it was.
 *
 * Each corner goes along the mean of the normals of its faces, farther where they lean, so that the
 * faces themselves go by the stated way. Use the supplied incidence when
 * seams are already joined. Otherwise join render copies by position.
 *
 * @param by Metres, not negative.
 * @param close Form a slab from an open lifted surface and its original corners.
 * @returns The surface, which bounds a volume where every side of its triangles has another one against it, or
 *   `null` where it has no triangle.
 */
export function raiseSurface(
  { positions, indices, incidence }: Pick<IGarmentObstacle, "positions" | "indices" | "incidence">,
  by: number,
  id: string,
  close?: (surface: IAutoMovieRigSolidMesh, base: readonly number[]) => IAutoMovieRigSolidMesh | null,
): IAutoMovieRigSolidMesh | null {
  const numbers: Map<string | number, number> = new Map();
  const places: number[] = [];
  const corners: readonly number[] = Array.from(indices, (vertex) => {
    const at: number = 3 * vertex;
    const key: string | number = incidence === "indices"
      ? vertex
      : `${positions[at]},${positions[at + 1]},${positions[at + 2]}`;
    const known: number | undefined = numbers.get(key);
    if (known !== undefined) return known;
    const corner: number = numbers.size;
    numbers.set(key, corner);
    places.push(positions[at]!, positions[at + 1]!, positions[at + 2]!);
    return corner;
  });
  const kept: number[] = [];
  const faces: (readonly number[])[] = [];
  const sums: Float64Array = new Float64Array(places.length);
  for (let at: number = 0; at + 2 < corners.length; at += 3) {
    const own: readonly number[] = corners.slice(at, at + 3);
    const [a, b, c] = own.map((corner) => places.slice(3 * corner, 3 * corner + 3)) as [number[], number[], number[]];
    const [u, v]: readonly (readonly number[])[] = [b, c].map((to) => to.map((value, axis) => value - a[axis]!));
    const normal: readonly number[] = [
      u![1]! * v![2]! - u![2]! * v![1]!,
      u![2]! * v![0]! - u![0]! * v![2]!,
      u![0]! * v![1]! - u![1]! * v![0]!,
    ];
    const length: number = normalLength(normal);
    if (length === 0) continue;
    kept.push(...own);
    const unit: readonly number[] = normal.map((value) => value / length);
    faces.push(unit);
    // Splitting a face by a diagonal splits its corner angle, leaving its contribution unchanged.
    const vertices: readonly number[][] = [a, b, c];
    for (const [i, corner] of own.entries()) {
      const start: number[] = vertices[i]!;
      const next: number[] = vertices[(i + 1) % 3]!;
      const last: number[] = vertices[(i + 2) % 3]!;
      const dot: number = start.reduce(
        (sum, value, axis) => sum + (next[axis]! - value) * (last[axis]! - value),
        0,
      );
      const angle: number = AutoMovieGeometryMath.atan2(length, dot);
      for (let axis: number = 0; axis < 3; ++axis)
        sums[3 * corner + axis]! += angle * unit[axis]!;
    }
  }
  if (faces.length === 0) return null;
  /** The least share of a move along the mean that a face at the corner feels. */
  const leans: Float64Array = new Float64Array(numbers.size).fill(1);
  for (let corner: number = 0; corner < numbers.size; ++corner) {
    const own: Float64Array = sums.subarray(3 * corner, 3 * corner + 3);
    const length: number = normalLength(own);
    if (length > 0) for (let axis: number = 0; axis < 3; ++axis) own[axis]! /= length;
  }
  for (const [at, corner] of kept.entries()) {
    const face: readonly number[] = faces[Math.floor(at / 3)]!;
    leans[corner] = Math.min(leans[corner]!, [0, 1, 2].reduce((sum, axis) => sum + face[axis]! * sums[3 * corner + axis]!, 0));
  }
  const mesh: IAutoMovieRigSolidMesh = {
    kind: "mesh",
    id,
    material: "",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    positions: Float64Array.from(places, (value, k) => value + (by * sums[k]!) / Math.max(SHARPEST, leans[Math.floor(k / 3)]!)),
    indices: Uint32Array.from(kept),
    closed: true,
  };
  if (surfaceFault(mesh, incidence) === null) return mesh;
  const open = { ...mesh, closed: false };
  return by > 0 && close ? close(open, places) ?? open : open;
}

/** Least share by which a corner still goes farther. A guess: a sharper tip would become a spike, so it is blunted. */
const SHARPEST: number = 1 / 2;

function normalLength(normal: ArrayLike<number>): number {
  const x: number = normal[0]!;
  const y: number = normal[1]!;
  const z: number = normal[2]!;
  return Math.sqrt(x * x + y * y + z * z);
}
