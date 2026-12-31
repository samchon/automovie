import { AutoMovieGeometryMeshFollow, AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IGarmentRise } from "./IGarmentRise";
import type { IGarmentTouch } from "./IGarmentTouch";
import { prepareGarmentRise } from "./prepareGarmentRise";

const { refitMeshQueryHierarchy } = AutoMovieGeometryMeshQueryHierarchyOperations;

/** Prepare a surface below a cloth, the skin or another garment, for the cloth to rest on. */
export function prepareGarmentTouch(
  sheet: AutoMovieGeometryMeshFollow.ISheet,
  neutral: ArrayLike<number>,
  thickness?: IAutoMovieGarmentSolver.IThickness,
  root: IAutoMovieMeshQueryHierarchy<AutoMovieGeometryMeshFollow.IEntry> = AutoMovieGeometryMeshFollow.box(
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
  let boxes: IAutoMovieMeshQueryHierarchy<AutoMovieGeometryMeshFollow.IEntry> | undefined;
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

  function hierarchy(): IAutoMovieMeshQueryHierarchy<AutoMovieGeometryMeshFollow.IEntry> {
    boxes ??= refitMeshQueryHierarchy(root, (
      { face }: AutoMovieGeometryMeshFollow.IEntry,
    ): AutoMovieGeometryMeshFollow.IEntry =>
      AutoMovieGeometryMeshFollow.box.face(indices, positions, face));
    return boxes;
  }

  /** The local search and sparse normal replay each own one visit stamp. */
  function beginVisit(): void {
    if (++stamp > 0xffffffff) {
      marks.fill(0);
      stamp = 1;
    }
  }

  function pose(next: ArrayLike<number>): void {
    positions = next;
    if (snapshot !== undefined && snapshot.length === next.length) {
      let rows: Set<number> | undefined;
      let work: number = 0;
      let last: number = -1;
      for (let k: number = 0; k < next.length; ++k) {
        const value: number = next[k]!;
        if (Object.is(snapshot[k], value)) continue;
        snapshot[k] = value;
        if (work >= marks.length) continue;
        const row: number = Math.floor(k / 3);
        if (row === last) continue;
        last = row;
        rows ??= new Set();
        // Moving one vertex changes the normal at all three corners of
        // each incident face. Stop gathering once a full pass costs less.
        for (let at: number = starts[row]!; at < starts[row + 1]!; ++at) {
          const first: number = 3 * faces[at]!;
          for (let i: number = first; i < first + 3; ++i) {
            const corner: number = indices[i]!;
            if (rows.has(corner)) continue;
            rows.add(corner);
            work += starts[corner + 1]! - starts[corner]!;
          }
        }
      }
      if (!rows || rows.size === 0) return;
      boxes = undefined;
      if (work < marks.length) {
        // A face may contribute to all three changed rows. Visit it once,
        // then replay only those corners, in the original summation order.
        beginVisit();
        const selected: number[] = [];
        for (const row of rows) {
          normals.fill(0, 3 * row, 3 * row + 3);
          for (let at: number = starts[row]!; at < starts[row + 1]!; ++at) {
            const face: number = faces[at]!;
            if (marks[face] === stamp) continue;
            marks[face] = stamp;
            selected.push(face);
          }
        }
        // For a broad edit, scanning the marks costs less than sorting.
        if (selected.length * (32 - Math.clz32(selected.length - 1)) < marks.length) {
          selected.sort((a, b) => a - b);
          for (const face of selected) addFace(3 * face, rows);
        } else {
          for (let face: number = 0; face < marks.length; ++face)
            if (marks[face] === stamp) addFace(3 * face, rows);
        }
        return;
      }
    } else {
      snapshot = Float64Array.from(next);
      boxes = undefined;
    }
    normals.fill(0);
    for (let i: number = 0; i < indices.length; i += 3) addFace(i);
  }

  /** Add a face's area normal to the affected corners, or all three on a full pass. */
  function addFace(i: number, rows?: ReadonlySet<number>): void {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const ux: number = positions[b]! - ax;
    const uy: number = positions[b + 1]! - ay;
    const uz: number = positions[b + 2]! - az;
    const vx: number = positions[c]! - ax;
    const vy: number = positions[c + 1]! - ay;
    const vz: number = positions[c + 2]! - az;
    const x: number = uy * vz - uz * vy;
    const y: number = uz * vx - ux * vz;
    const z: number = ux * vy - uy * vx;
    if (!rows || rows.has(indices[i]!)) {
      normals[a]! += x;
      normals[a + 1]! += y;
      normals[a + 2]! += z;
    }
    if (!rows || rows.has(indices[i + 1]!)) {
      normals[b]! += x;
      normals[b + 1]! += y;
      normals[b + 2]! += z;
    }
    if (!rows || rows.has(indices[i + 2]!)) {
      normals[c]! += x;
      normals[c + 1]! += y;
      normals[c + 2]! += z;
    }
  }

  function own(x: number, y: number, z: number): number {
    return AutoMovieGeometryMeshFollow.find(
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
      AutoMovieGeometryMeshFollow.measure(indices, positions, from, x, y, z, shares),
    ];
    let [a, b, c] = [shares[0]!, shares[1]!, shares[2]!];
    beginVisit();
    marks[from] = stamp;
    for (let last: number = -1; last !== face;) {
      last = face;
      for (let corner: number = 0; corner < 3; ++corner) {
        const row: number = indices[3 * last + corner]!;
        for (let i: number = starts[row]!; i < starts[row + 1]!; ++i) {
          const next: number = faces[i]!;
          if (marks[next] === stamp) continue;
          marks[next] = stamp;
          const distance: number = AutoMovieGeometryMeshFollow.measure(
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
    const found: AutoMovieGeometryMeshFollow.IPlace | null = AutoMovieGeometryMeshFollow.find(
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
