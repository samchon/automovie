import {
  AutoMovieGeometryMath,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import type { GarmentFollow } from "./GarmentFollow";
import type { IGarmentBind } from "./IGarmentBind";
import type { IGarmentPlace } from "./IGarmentPlace";
import type { IGarmentSheet } from "./IGarmentSheet";
import { bindGarmentPoint } from "./bindGarmentPoint";
import { boxGarmentSheet } from "./boxGarmentSheet";
import { findGarmentPlace } from "./findGarmentPlace";
import { frameGarmentFace } from "./frameGarmentFace";
import { measureGarmentFace } from "./measureGarmentFace";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { spreadGarmentSheet } from "./spreadGarmentSheet";

const { refuseGeometry } = AutoMovieGeometryResultOperations;

/**
 * Bind points to a neutral skin, so that they keep their place on it and their
 * distance from it in every pose.
 *
 * The points lie in the cells of a sparse lattice. Each corner of a cell follows
 * the face of the skin nearest to it with its offset from there, and a point
 * takes the mean of the corners of its cell by its place in it. A trim, its
 * stitching and the cloth below so move by one field without a step and do not
 * part.
 *
 * A cell in a narrow gap reaches skin on both sides of it, which
 * part in a pose. A point therefore takes a corner's nearest skin only where
 * that hangs together with the point's own place, and otherwise the nearest skin
 * round that place. Such a corner exists once for each skin it follows.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of tailored
 *   clothes, ported. There the offset of a corner turns with the joint of the nearest skin.
 *   Here it turns with the face, as the pins do there, because a posed skin comes without its
 *   joints. The skin on one side of a gap is told from the other here by the way over the surface
 *
 * @param skin The neutral skin, whose copies of a row along a seam its indices name as one.
 * @returns The binding of `XYZ` triples in metres, or why the skin cannot
 *   carry them.
 */
export function prepareGarmentFollow(
  skin: IAutoMovieGarmentSolver.ISurface,
  sheet: IGarmentSheet = prepareGarmentSheet(
    skin.indices,
    skin.positions.length / 3,
  ),
  root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> = boxGarmentSheet(
    sheet,
    skin.positions,
  ),
): IAutoMovieResult<
  (
    points: ArrayLike<number>,
    anchors?: Uint32Array,
  ) => IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const { positions } = skin;
  if (sheet.nonmanifold !== undefined)
    return refuseGeometry("mesh", "More than two faces of the skin share an edge.",
      { path: "skin.indices", value: sheet.nonmanifold });
  if (!sheet.indices.length)
    return refuseGeometry("mesh", "The skin has no face that may carry cloth.", { path: "skin.indices" });
  const nearest = (point: Vector): IGarmentPlace => findGarmentPlace(
    root,
    sheet.indices,
    positions,
    point,
  )!;
  return { success: true, value: bind };

  function bind(
    points: ArrayLike<number>,
    anchors?: Uint32Array,
  ): IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null> {
    const corners: IGarmentBind[] = [];
    /** Of each corner, the place of its face among those that carry any. */
    const carriers: number[] = [];
    const order: Map<number, number> = new Map();
    const free: Map<string, IGarmentPlace> = new Map();
    const known: Map<string, number> = new Map();
    const places: Uint32Array = new Uint32Array(8 * points.length / 3);
    const weights: Float64Array = new Float64Array(places.length);
    const shares: Float64Array = new Float64Array(3);
    for (let i: number = 0; i < points.length; i += 3) {
      const point: Vector = [points[i]!, points[i + 1]!, points[i + 2]!];
      const face = anchors?.[i / 3];
      // The contact pass already found the supporting face. Recover its
      // barycentric location without another search across the whole skin.
      const own: IGarmentPlace = face === undefined
        ? nearest(point)
        : {
            face,
            distance: measureGarmentFace(
              sheet.indices,
              positions,
              face,
              ...point,
              shares,
            ),
            shares: [shares[0]!, shares[1]!, shares[2]!],
          };
      const home: Vector = placeOf(own);
      const cell: number[] = [0, 1, 2].map((axis) =>
        Math.floor(points[i + axis]! / CELL),
      );
      const within: number[] = cell.map(
        (low, axis) => points[i + axis]! / CELL - low,
      );
      for (let k: number = 0; k < 8; ++k) {
        const step: number[] = [k & 1, k >> 1 & 1, k >> 2];
        const weight: number = within.reduce(
          (product, share, axis) => product * (step[axis] ? share : 1 - share),
          1,
        );
        // A point on a wall of its cell counts fewer corners.
        if (weight === 0) continue;
        const spot: number[] = cell.map((low, axis) => low + step[axis]!);
        const corner: string = spot.join();
        const at: Vector = [spot[0]! * CELL, spot[1]! * CELL, spot[2]! * CELL];
        let place: IGarmentPlace | undefined = free.get(corner);
        if (!place) free.set(corner, place = nearest(at));
        if (!joined(own.face, home, place))
          place = nearestRound(own.face, home, at);
        const key: string = `${corner} ${place.face}`;
        let id: number | undefined = known.get(key);
        if (id === undefined) {
          const rows: Vector = rowsOf(place.face);
          const bound: IGarmentBind | null = bindGarmentPoint(
            positions,
            at,
            rows,
            place.shares,
          );
          if (!bound)
            return refuseGeometry("mesh", "The skin below the cloth has no area.",
              { path: "skin.positions", value: rows[0] });
          id = corners.length;
          known.set(key, id);
          corners.push(bound);
          if (!order.has(place.face)) order.set(place.face, order.size);
          carriers.push(order.get(place.face)!);
        }
        places[8 * i / 3 + k] = id;
        weights[8 * i / 3 + k] = weight;
      }
    }
    return {
      success: true,
      value: (skin, out, report) =>
        followGarment(
          corners,
          carriers,
          places,
          weights,
          skin,
          out,
          sheet,
          positions,
          report,
        ),
    };
  }

  function rowsOf(face: number): Vector {
    return [
      sheet.indices[3 * face]!,
      sheet.indices[3 * face + 1]!,
      sheet.indices[3 * face + 2]!,
    ];
  }

  function placeOf({ face, shares }: IGarmentPlace): Vector {
    const rows: Vector = rowsOf(face);
    const along = (axis: number): number =>
      rows.reduce(
        (sum, row, corner) => sum + shares[corner]! * positions[3 * row + axis]!,
        0,
      );
    return [along(0), along(1), along(2)];
  }

  /** Whether the skin hangs together from a point's own face to a place, no further away than that place. */
  function joined(face: number, home: Vector, place: IGarmentPlace): boolean {
    if (face === place.face) return true;
    const [x, y, z] = placeOf(place);
    const radius: number = AutoMovieGeometryMath.hypot(x - home[0], y - home[1], z - home[2]) +
      DETOUR;
    return spreadGarmentSheet(
      sheet,
      positions,
      face,
      home,
      radius,
      (next) => next === place.face,
    );
  }

  function nearestRound(
    from: number,
    home: Vector,
    point: Vector,
  ): IGarmentPlace {
    const weights: Float64Array = new Float64Array(3);
    let place: IGarmentPlace = {
      face: from,
      shares: [0, 0, 0],
      distance: Infinity,
    };
    spreadGarmentSheet(sheet, positions, from, home, HOME, (face) => {
      const distance: number = measureGarmentFace(
        sheet.indices,
        positions,
        face,
        ...point,
        weights,
      );
      if (distance < place.distance)
        place = { face, shares: [weights[0]!, weights[1]!, weights[2]!], distance };
      else if (distance === place.distance) {
        const candidate: IGarmentPlace = {
          face,
          shares: [weights[0]!, weights[1]!, weights[2]!],
          distance,
        };
        // Match the hierarchy on a shared edge, even when a closer
        // disconnected sheet made us approach it from the other face,
        // without jumping across a gap to an unjoined wall.
        const reach: boolean = joined(from, home, candidate);
        const kept: boolean = joined(from, home, place);
        if ((reach && !kept) || (reach === kept && face < place.face))
          place = candidate;
      }
      return false;
    });
    return place;
  }
}

type Vector = IGarmentBind.Vector;

/** Edge of a cell of the lattice in metres, as in the cited program. */
const CELL: number = 0.022;

/** How much further in metres than its nearest skin a corner may be reached over the skin. */
const DETOUR: number = 0.004;

/** Skin in metres round the place of a point that its corners may follow instead. */
const HOME: number = 0.05;

/** Carry the corners of the lattice with their faces, and every point with the corners of its cell. */
function followGarment(
  corners: readonly IGarmentBind[],
  carriers: readonly number[],
  places: Uint32Array,
  weights: Float64Array,
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
  sheet: IGarmentSheet,
  rest: ArrayLike<number>,
  report?: (face: number) => void,
): void {
  const posed: Float64Array = new Float64Array(3 * corners.length);
  /** The frame of each face that carries a corner, read once for all its corners. */
  const frames: Frame[] = [];
  for (let i: number = 0; i < corners.length; ++i) {
    const { rows, shares, offset }: IGarmentBind = corners[i]!;
    const axes: Frame = frames[carriers[i]!] ??=
      frameGarmentFace(skin, rows) ?? carryFrame(rows, sheet, rest, skin, (
        face: number,
      ): void => report?.(face));
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 0; k < 3; ++k)
        place +=
          shares[k]! * skin[3 * rows[k]! +
          axis]! + offset[k]! * axes[k]![axis]!;
      posed[3 * i + axis] = place;
    }
  }
  for (let i: number = 0; 8 * i < places.length; ++i)
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 8 *
        i; k < 8 * i + 8; ++k)
        place += weights[k]! * posed[3 * places[k]! +
        axis]!;
      out[3 * i + axis] = place;
    }
}

type Frame = readonly [Vector, Vector, Vector];

/** A collapsed face keeps its barycentric anchors. Transport its offset
 * by the change of frame across a surviving shared edge.
 * @reference R. Sumner and J. Popović, Deformation Transfer for Triangle Meshes, 2004.
 */
function carryFrame(
  rows: Vector, sheet: IGarmentSheet, rest: ArrayLike<number>,
  skin: ArrayLike<number>, report: (face: number) => void,
): Frame {
  const own: Frame = frameGarmentFace(rest, rows)!;
  let source: number | undefined;
  for (let edge: number = 0; edge < 3; ++edge) {
    const a: number = rows[edge]!;
    const b: number = rows[(edge + 1) % 3]!;
    for (let i: number = sheet.starts[a]!; i < sheet.starts[a + 1]!; ++i) {
      const other: number = sheet.faces[i]!;
      const k: number = 3 * other;
      const adjacent: Vector = [
        sheet.indices[k]!,
        sheet.indices[k + 1]!,
        sheet.indices[k + 2]!,
      ];
      if (
        adjacent[0] === rows[0] &&
        adjacent[1] === rows[1] &&
        adjacent[2] === rows[2]
      ) {
        source = sheet.ordinals[other]!;
        continue;
      }
      if (!adjacent.includes(b)) continue;
      const before: Frame | null = frameGarmentFace(rest, adjacent);
      const after: Frame | null = frameGarmentFace(skin, adjacent);
      if (!before || !after) continue;
      const turn = (axis: Vector): Vector => {
        const x: number = V.dot(axis, before[0]);
        const y: number = V.dot(axis, before[1]);
        const z: number = V.dot(axis, before[2]);
        const at = (i: number): number => x * after[0][i]! +
          y * after[1][i]! +
          z * after[2][i]!;
        return [at(0), at(1), at(2)];
      };
      return [turn(own[0]), turn(own[1]), turn(own[2])];
    }
  }
  report(source!);
  return own;
}
