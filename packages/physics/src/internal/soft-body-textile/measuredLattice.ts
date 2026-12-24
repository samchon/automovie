import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionHumanSoftCord,
  IAutoMovieMotionLattice,
  IAutoMovieMotionTextile,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3 as Point,
} from "@automovie/interface";

import { placementError } from "../inspection/placementError";
import { SOFT_MAX_COLLIDERS } from "../soft-body-limits/SOFT_MAX_COLLIDERS";

/** Emit each world rest point once. Solver and boundary admission follow in prepareSoftReplay. */
export function measuredLattice({
  id, source, rows, columns, radius, anchors, place, local, mass,
}: IGrid): IAutoMovieResult<IAutoMovieMotionLattice, IAutoMovieConstraintError, null> {
  const errors: IAutoMovieConstraintError[] = [];
  const colliders = source.colliders ?? [];
  if (colliders.length > SOFT_MAX_COLLIDERS)
    errors.push(placementError("colliders", colliders.length, `at most ${SOFT_MAX_COLLIDERS} colliders`));
  if (radius <= 0)
    errors.push(placementError("contact.thickness", radius, "a positive finite particle radius"));
  if (source.friction < 0)
    errors.push(placementError("friction", source.friction, "a nonnegative finite friction coefficient"));
  if (errors.length) return { success: false, errors, value: null };
  const rest: number[] = [];
  const masses: number[] = [];
  for (let row = 0; row < rows; ++row)
    for (let column = 0; column < columns; ++column) {
      const point: Point = place(local(row, column));
      const kg: number = mass(row, column);
      // Computed per-particle mass and transformed coordinates can overflow binary64.
      if (kg <= 0 || AutoMovieGeometryMath.overflowsBinary64(kg))
        errors.push(placementError(`mass[${masses.length}]`, kg, "positive finite particle mass in kg"));
      if (
        AutoMovieGeometryMath.overflowsBinary64(point.x) ||
        AutoMovieGeometryMath.overflowsBinary64(point.y) ||
        AutoMovieGeometryMath.overflowsBinary64(point.z)
      )
        errors.push(placementError(`rest[${rest.length}]`, point, "a finite world point in metres"));
      if (errors.length) return { success: false, errors, value: null };
      rest.push(point.x, point.y, point.z);
      masses.push(kg);
    }
  return {
    success: true,
    value: {
      type: "lattice",
      version: 1,
      id,
      units: "meter",
      lattice: { rows, columns },
      rest,
      mass: masses,
      anchors,
      states: [],
      wind: null,
      solver: structuredClone(source.solver),
      colliders: structuredClone([...colliders]),
      contact: { thickness: radius, friction: source.friction },
      selfCollision: source.type === "cord"
        ? (source.selfCollision ?? false)
        : true,
      ...(source.type === "cord" && { tethers: { distance: "geodesic", stretch: 1 } }),
    },
  };
}

interface IGrid {
  id: string;
  source: IAutoMovieMotionTextile | IAutoMovieMotionHumanSoftCord;
  rows: number;
  columns: number;
  radius: number;
  anchors: IAutoMovieSoftAnchor[];
  place: (local: Point) => Point;
  local: (row: number, column: number) => Point;
  mass: (row: number, column: number) => number;
}
