import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple as Triple,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FREE_FLIGHT_FINEST } from "./FREE_FLIGHT_FINEST";
import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";
import type { IFreeFlightRow } from "./IFreeFlightRow";
import type { IFreeFlightSpinProps } from "./IFreeFlightSpinProps";
import { agreeFreeFlightRecords } from "./agreeFreeFlightRecords";
import { integrateFreeFlightRotation } from "./integrateFreeFlightRotation";
import { tabulateFreeFlight } from "./tabulateFreeFlight";

/**
 * Turn a body in free flight by the angular momentum it leaves its support
 * with.
 *
 * Nothing in the air changes that momentum, so the turning speed at release and
 * the declared shapes decide every later attitude. The steps are halved until
 * the attitudes drawn through the coarser records agree with the finer ones as
 * closely as film shows, as in `prepareFreeFlightTurn`.
 *
 * @returns The attitudes relative to the one at release, one record per step,
 *   or null for a body without an inertia to hold the momentum.
 */
export function prepareFreeFlightSpin({
  knots,
  shape,
  spin,
}: IFreeFlightSpinProps): readonly IFreeFlightRotationRecord[] | null {
  const body: IFreeFlightInertiaSample = shape(knots[0]!);
  const column = (axis: Vector): Triple => triple(body.solve(axis));
  // The inverse inertia times the momentum is the spin.
  const own: Triple | null = Solid.solve3(
    column({ x: 1, y: 0, z: 0 }),
    column({ x: 0, y: 1, z: 0 }),
    column({ x: 0, y: 0, z: 1 }),
    triple(spin),
  );
  if (own === null) return null;
  const momentum: Vector = V.add(
    { x: own[0], y: own[1], z: own[2] },
    body.relative,
  );
  const fly = (
    table: readonly IFreeFlightRow[],
  ): readonly IFreeFlightRotationRecord[] =>
    integrateFreeFlightRotation(table, Q.identity(), [], momentum).records;

  const tolerance: number = Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
  const turned: number = V.length(spin) * (knots.at(-1)! - knots[0]!);
  let count: number = Math.max(1, Math.ceil(turned / (Math.PI / 2)));
  let table: IFreeFlightRow[] = tabulateFreeFlight(knots, shape, count);
  let coarse: readonly IFreeFlightRotationRecord[] = fly(table);
  while (1 / count >= FREE_FLIGHT_FINEST) {
    count *= 2;
    table = tabulateFreeFlight(knots, shape, count, table);
    const fine: readonly IFreeFlightRotationRecord[] = fly(table);
    if (agreeFreeFlightRecords(coarse, fine, tolerance)) return fine;
    coarse = fine;
  }
  return null;
}

function triple({ x, y, z }: Vector): Triple {
  return [x, y, z];
}
