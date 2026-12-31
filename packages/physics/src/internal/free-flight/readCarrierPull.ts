import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import { goesEvenly } from "./goesEvenly";
import { joinsCarrier } from "./joinsCarrier";

/**
 * Read the initial acceleration and constant jerk of a translating carrier on one cubic piece.
 *
 * Subtraction changes neither the difference of two movements nor the variation of outside forces,
 * which are still read at the original world states. Reject a change of piece or of attitude.
 */
export function readCarrierPull(
  { mass, gravity }: Pick<IFlightCase, "mass" | "gravity">,
  carrier: AutoMoviePhysicsInfluencePreparing.IMove,
  start: number,
  end: number,
): (Pick<IFlightCase, "mass" | "gravity"> & {
  readonly gain: readonly [number, number, number];
  readonly jerk: readonly [number, number, number] | null;
}) | null {
  if (goesEvenly(carrier, start, end)) return { mass, gravity, gain: [0, 0, 0], jerk: null };
  const { place, attitude } = carrier;
  if (!standsWithin(attitude, start, end, "right") || place.width !== 3) return null;
  const { times, coefficients } = place;
  const { piece, pass, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", place.repeats?.count);
  const knot = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass);
  if (outside || knot < end) return null;
  if (knot === end && !joinsCarrier(place, end)) return null;
  const at: number = 12 * piece;
  const dt: number = start - AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass);
  const jerk: [number, number, number] = [6 * coefficients[at + 3]!, 6 * coefficients[at + 7]!, 6 * coefficients[at + 11]!];
  const x: number = 2 * coefficients[at + 2]! + dt * jerk[0];
  const y: number = 2 * coefficients[at + 6]! + dt * jerk[1];
  const z: number = 2 * coefficients[at + 10]! + dt * jerk[2];
  return {
    mass, gravity: { x: gravity.x - x, y: gravity.y - y, z: gravity.z - z },
    gain: [x, y, z], jerk: jerk.some((one) => one !== 0) ? jerk : null,
  };
}

