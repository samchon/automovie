import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IGarmentPlace } from "./IGarmentPlace";
import type { IGarmentRise } from "./IGarmentRise";
import type { IGarmentSheet } from "./IGarmentSheet";
import type { IGarmentTouch } from "./IGarmentTouch";
import { boxGarmentSheet } from "./boxGarmentSheet";
import { findGarmentPlace } from "./findGarmentPlace";
import { measureGarmentFace } from "./measureGarmentFace";
import { prepareGarmentRise } from "./prepareGarmentRise";

const { refitMeshQueryHierarchy } = AutoMovieGeometryMeshQueryHierarchyOperations;

/** Prepare a surface below a cloth, the skin or another garment, for the cloth to rest on. */
export function prepareGarmentTouch(
  sheet: IGarmentSheet,
  neutral: ArrayLike<number>,
  thickness?: IAutoMovieGarmentSolver.IThickness,
  root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> = boxGarmentSheet(
    sheet,
    neutral,
  ),
): IGarmentTouch {
  const { indices, starts, faces, rim, free, ordinals } = sheet;
  const offsets: Float64Array | undefined = thickness?.faces
    ? Float64Array.from(
        ordinals,
        (i) => (thickness.faces![i]! - thickness.base) / 2,
      )
    : undefined;
  let extra: number = 0;
  if (offsets) for (const offset of offsets) extra = Math.max(extra, offset);
  let boxes: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> | undefined;
  let positions: ArrayLike<number> = neutral;
  let snapshot: Float64Array | undefined;
  const normals: Float64Array = new Float64Array(neutral.length);
  const shares: Float64Array = new Float64Array(3);
  const marks: Uint32Array = new Uint32Array(indices.length / 3);
  let stamp: number = 0;
  pose(neutral);
  // `root` was built from `neutral`, so reuse it directly until the pose changes.
  boxes = root;
  const climb: IGarmentRise = prepareGarmentRise(sheet, offsets);
  return {
    pose,
    own,
    near,
    any,
    extra,
    surface,
    rise: (...given) => climb(positions, normals, ...given),
  };

  function surface(): ReturnType<IGarmentTouch["surface"]> {
    return { positions, indices, offsets, boxes: hierarchy() };
  }

  function hierarchy(): IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> {
    boxes ??= refitMeshQueryHierarchy(root, (
      { face }: boxGarmentSheet.IEntry,
    ): boxGarmentSheet.IEntry =>
      boxGarmentSheet.face(indices, positions, face));
    return boxes;
  }

  function pose(next: ArrayLike<number>): void {
    if (snapshot !== undefined && snapshot.length === next.length) {
      let same: boolean = true;
      for (let k: number = 0; k < next.length; ++k) {
        if (!Object.is(snapshot[k], next[k])) {
          same = false;
          break;
        }
      }
      if (same) {
        positions = next;
        return;
      }
    }
    if (snapshot === undefined || snapshot.length !== next.length)
      snapshot = Float64Array.from(next);
    else snapshot.set(next);
    [positions, boxes] = [next, undefined];
    normals.fill(0);
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = 3 * indices[i]!;
      const b: number = 3 * indices[i + 1]!;
      const c: number = 3 * indices[i + 2]!;
      const ax: number = next[a]!;
      const ay: number = next[a + 1]!;
      const az: number = next[a + 2]!;
      const ux: number = next[b]! - ax;
      const uy: number = next[b + 1]! - ay;
      const uz: number = next[b + 2]! - az;
      const vx: number = next[c]! - ax;
      const vy: number = next[c + 1]! - ay;
      const vz: number = next[c + 2]! - az;
      const x: number = uy * vz - uz * vy;
      const y: number = uz * vx - ux * vz;
      const z: number = ux * vy - uy * vx;
      normals[a]! += x;
      normals[a + 1]! += y;
      normals[a + 2]! += z;
      normals[b]! += x;
      normals[b + 1]! += y;
      normals[b + 2]! += z;
      normals[c]! += x;
      normals[c + 1]! += y;
      normals[c + 2]! += z;
    }
  }

  function own(x: number, y: number, z: number): number {
    return findGarmentPlace(
      root,
      indices,
      neutral,
      [x, y, z],
      Infinity,
      offsets,
      extra,
    )!.face;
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
    if (++stamp > 0xffffffff) {
      marks.fill(0);
      stamp = 1;
    }
    marks[from] = stamp;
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
          if (offsets) {
            const gap: number = Math.sqrt(distance) - offsets[next]!;
            const best: number = Math.sqrt(least) - offsets[face]!;
            if (gap > best || (gap === best && next >= face)) continue;
          } else if (distance > least || (distance === least && next >= face)) continue;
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
    const found: IGarmentPlace | null = findGarmentPlace(
      hierarchy(),
      indices,
      positions,
      [x, y, z],
      reach * reach,
      offsets,
      extra,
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
    // Two rim vertices can bound a shared diagonal. For an edge, only
    // incidence of the opposite edge counts. For a corner, use its rim flag.
    if (a === 0 ? (b === 0 ? rim[r] : c === 0 ? rim[q] : free[3 * face]) :
      b === 0 ? (c === 0 ? rim[p] : free[3 * face + 1]) : c === 0 && free[3 * face + 2])
      return Infinity;
    if (place.length > 6) place[6] = offsets?.[face] ?? 0;
    if (place.length > 7) place[7] = face;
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
    const length: number = Math.sqrt(place[3]! * place[3]! + place[4]! * place[4]! + place[5]! * place[5]!) ||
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
