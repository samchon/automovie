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
  close?: (
    surface: IAutoMovieRigSolidMesh,
    base: Float64Array,
  ) => IAutoMovieRigSolidMesh | null,
): IAutoMovieRigSolidMesh | null {
  const { corners, places } = joinCorners(positions, indices, incidence);
  const whole: number = corners.length - corners.length % 3;
  /** The corners of the faces with an area, and three numbers for the normal of each. */
  const kept: Uint32Array = new Uint32Array(whole);
  const faces: Float64Array = new Float64Array(whole);
  const sums: Float64Array = new Float64Array(places.length);
  let end: number = 0;
  for (let at: number = 0; at < whole; at += 3) {
    const [a, b, c]: readonly number[] = [
      3 * corners[at]!,
      3 * corners[at + 1]!,
      3 * corners[at + 2]!,
    ];
    const ux: number = places[b!]! - places[a!]!;
    const uy: number = places[b! + 1]! - places[a! + 1]!;
    const uz: number = places[b! + 2]! - places[a! + 2]!;
    const vx: number = places[c!]! - places[a!]!;
    const vy: number = places[c! + 1]! - places[a! + 1]!;
    const vz: number = places[c! + 2]! - places[a! + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (length === 0) continue;
    faces[end] = nx / length;
    faces[end + 1] = ny / length;
    faces[end + 2] = nz / length;
    // Splitting a face by a diagonal splits its corner angle, leaving its contribution unchanged.
    for (let i: number = 0; i < 3; ++i) {
      const corner: number = corners[at + i]!;
      kept[end + i] = corner;
      const start: number = 3 * corner;
      const next: number = 3 * corners[at + (i + 1) % 3]!;
      const last: number = 3 * corners[at + (i + 2) % 3]!;
      const dot: number =
        (places[next]! - places[start]!) * (places[last]! - places[start]!) +
        (places[next +
          1]! -
          places[start +
          1]!) * (places[last +
          1]! -
          places[start +
          1]!) +
        (places[next +
          2]! -
          places[start +
          2]!) * (places[last +
          2]! -
          places[start +
          2]!);
      const angle: number = AutoMovieGeometryMath.atan2(length, dot);
      sums[start] = sums[start]! + angle * faces[end]!;
      sums[start + 1] = sums[start + 1]! + angle * faces[end + 1]!;
      sums[start + 2] = sums[start + 2]! + angle * faces[end + 2]!;
    }
    end += 3;
  }
  if (end === 0) return null;
  for (let at: number = 0; at < sums.length; at += 3) {
    const [x, y, z]: readonly number[] = [
      sums[at]!,
      sums[at + 1]!,
      sums[at + 2]!,
    ];
    const length: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
    if (length === 0) continue;
    sums[at] = x! / length;
    sums[at + 1] = y! / length;
    sums[at + 2] = z! / length;
  }
  /** The least share of a move along the mean that a face at the corner feels. */
  const leans: Float64Array = new Float64Array(places.length / 3).fill(1);
  for (let at: number = 0; at < end; ++at) {
    const corner: number = kept[at]!;
    const face: number = at - at % 3;
    leans[corner] = Math.min(
      leans[corner]!,
      faces[face]! * sums[3 * corner]! + faces[face + 1]! * sums[3 * corner + 1]! + faces[face + 2]! * sums[3 * corner + 2]!,
    );
  }
  const raised: Float64Array = new Float64Array(places.length);
  for (let k: number = 0; k < raised.length; ++k)
    raised[k] =
      places[k]! + (by *
      sums[k]!) / Math.max(SHARPEST, leans[(k - k % 3) / 3]!);
  const mesh: IAutoMovieRigSolidMesh = {
    kind: "mesh",
    id,
    material: "",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions: raised,
    indices: kept.slice(0, end),
    closed: true,
  };
  if (surfaceFault(mesh, incidence) === null) return mesh;
  const open = { ...mesh, closed: false };
  return by > 0 && close ? (close(open, places) ?? open) : open;
}

/** Number the corners in the order in which the faces name them, one for each place or each vertex. */
function joinCorners(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  incidence: IGarmentObstacle["incidence"],
): { readonly corners: Uint32Array; readonly places: Float64Array } {
  const corners: Uint32Array = new Uint32Array(indices.length);
  const places: Float64Array = new Float64Array(positions.length);
  /** The number of each vertex after the first use, counted from 1. */
  const known: Uint32Array = new Uint32Array(positions.length / 3);
  const spots: Map<string, number> = new Map();
  let count: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const vertex: number = indices[i]!;
    if (known[vertex] === 0) {
      const at: number = 3 * vertex;
      const spot: string | null = incidence === "indices"
        ? null
        : `${positions[at]},${positions[at + 1]},${positions[at + 2]}`;
      const twin: number | undefined = spot === null
        ? undefined
        : spots.get(spot);
      if (twin === undefined) {
        places[3 * count] = positions[at]!;
        places[3 * count + 1] = positions[at + 1]!;
        places[3 * count + 2] = positions[at + 2]!;
        if (spot !== null) spots.set(spot, count);
        known[vertex] = ++count;
      } else known[vertex] = twin + 1;
    }
    corners[i] = known[vertex]! - 1;
  }
  return { corners, places: places.slice(0, 3 * count) };
}

/** Least share by which a corner still goes farther. A guess: a sharper tip would become a spike, so it is blunted. */
const SHARPEST: number = 1 / 2;
