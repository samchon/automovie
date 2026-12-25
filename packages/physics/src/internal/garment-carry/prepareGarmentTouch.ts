import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentPlace } from "./IGarmentPlace";
import type { IGarmentSheet } from "./IGarmentSheet";
import type { IGarmentTouch } from "./IGarmentTouch";
import { boxGarmentSheet } from "./boxGarmentSheet";
import { findGarmentPlace } from "./findGarmentPlace";
import { measureGarmentFace } from "./measureGarmentFace";

const { refitMeshQueryHierarchy } = AutoMovieGeometryMeshQueryHierarchyOperations;

/** Prepare a surface below a cloth, the skin or another garment, for the cloth to rest on. */
export function prepareGarmentTouch(
  sheet: IGarmentSheet,
  neutral: ArrayLike<number>,
): IGarmentTouch {
  const { indices, starts, faces, rim } = sheet;
  const root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> = boxGarmentSheet(
    sheet,
    neutral,
  );
  let boxes: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> | undefined;
  let positions: ArrayLike<number> = neutral;
  const normals: Float64Array = new Float64Array(neutral.length);
  const shares: Float64Array = new Float64Array(3);
  const marks: Uint32Array = new Uint32Array(indices.length / 3);
  let stamp: number = 0;
  pose(neutral);
  return { pose, own, near, any };

  function pose(next: ArrayLike<number>): void {
    [positions, boxes] = [next, undefined];
    normals.fill(0);
    for (let i: number = 0; i < indices.length; i += 3) {
      const [a, b, c] = [
        3 * indices[i]!,
        3 * indices[i + 1]!,
        3 * indices[i + 2]!,
      ];
      const [ux, uy, uz] = [
        next[b]! - next[a]!,
        next[b + 1]! - next[a + 1]!,
        next[b + 2]! - next[a + 2]!,
      ];
      const [vx, vy, vz] = [
        next[c]! - next[a]!,
        next[c + 1]! - next[a + 1]!,
        next[c + 2]! - next[a + 2]!,
      ];
      const [x, y, z] = [
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      ];
      for (const at of [a, b, c]) {
        normals[at]! += x;
        normals[at + 1]! += y;
        normals[at + 2]! += z;
      }
    }
  }

  function own(x: number, y: number, z: number): number {
    return findGarmentPlace(root, indices, neutral, [x, y, z])!.face;
  }

  function near(
    from: number,
    x: number,
    y: number,
    z: number,
    place: Float64Array,
  ): number {
    let [face, least] = [
      from,
      measureGarmentFace(indices, positions, from, x, y, z, shares),
    ];
    let [a, b, c] = [shares[0]!, shares[1]!, shares[2]!];
    marks[from] = ++stamp;
    for (let last: number = -1; last !== face;) {
      last = face;
      for (let corner: number = 0; corner < 3; ++corner) {
        const row: number = indices[3 * last + corner]!;
        for (let i: number = starts[row]!; i < starts[row + 1]!; ++i) {
          const next: number = faces[i]!;
          if (marks[next] === stamp) continue;
          marks[next] = stamp;
          const distance: number = measureGarmentFace(
            indices,
            positions,
            next,
            x,
            y,
            z,
            shares,
          );
          if (distance >= least) continue;
          [face, least] = [next, distance];
          [a, b, c] = [shares[0]!, shares[1]!, shares[2]!];
        }
      }
    }
    return read(face, a, b, c, least, x, y, z, place);
  }

  function any(
    x: number,
    y: number,
    z: number,
    reach: number,
    place: Float64Array,
  ): number {
    boxes ??=
      refitMeshQueryHierarchy(root, ({ face }) => boxGarmentSheet.face(indices, positions, face));
    const found: IGarmentPlace | null = findGarmentPlace(
      boxes,
      indices,
      positions,
      [x, y, z],
      reach ** 2,
    );
    return found
      ? read(found.face, ...found.shares, found.distance, x, y, z, place)
      : Infinity;
  }

  /** Write a place with its normal, and sign the distance by the normal. */
  function read(
    face: number, a: number, b: number, c: number, distance: number,
    x: number, y: number, z: number, place: Float64Array,
  ): number {
    const [p, q, r] = [
      indices[3 * face]!,
      indices[3 * face + 1]!,
      indices[3 * face + 2]!,
    ];
    const border: boolean = a === 0 || b === 0 || c === 0;
    if (
      border &&
      (a === 0 ||
      rim[p]) &&
      (b === 0 ||
      rim[q]) &&
      (c === 0 ||
      rim[r])
    )
      return Infinity;
    for (let axis: number = 0; axis < 3; ++axis) {
      place[axis] =
        a * positions[3 * p +
        axis]! + b * positions[3 * q +
        axis]! + c * positions[3 * r +
        axis]!;
      place[3 +
        axis] =
        a * normals[3 * p +
        axis]! + b * normals[3 * q +
        axis]! + c * normals[3 * r +
        axis]!;
    }
    const length: number = Math.sqrt(place[3]! ** 2 + place[4]! ** 2 + place[5]! ** 2) ||
      1;
    for (let axis: number = 3; axis < 6; ++axis) place[axis]! /= length;
    const side: number = (x -
      place[0]!) * place[3]! +
      (y -
      place[1]!) * place[4]! +
      (z -
      place[2]!) * place[5]!;
    return (side < 0 ? -1 : 1) * Math.sqrt(distance);
  }
}
