import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion as Rotation } from "@automovie/interface";

import type { IFreeFlightRotationRecord } from "./IFreeFlightRotationRecord";

/**
 * Whether the curve drawn through the records of one step passes those of half
 * the step.
 *
 * @param tolerance Radians between the two attitudes.
 */
export function agreeFreeFlightRecords(
  coarse: readonly IFreeFlightRotationRecord[],
  fine: readonly IFreeFlightRotationRecord[],
  tolerance: number,
): boolean {
  for (let i: number = 0; i < fine.length; ++i) {
    const from: IFreeFlightRotationRecord = coarse[Math.floor(i / 2)]!;
    const drawn: Rotation =
      i % 2 === 0 ? from.q : middle(from, coarse[(i + 1) / 2]!);
    if (Q.angle(drawn, fine[i]!.q) > tolerance) return false;
  }
  return true;
}

/** The middle of the cubic Hermite curve between two attitudes and their spins. */
function middle(
  a: IFreeFlightRotationRecord,
  b: IFreeFlightRotationRecord,
): Rotation {
  const from: Rotation = Q.multiply({ ...a.spin, w: 0 }, a.q);
  const to: Rotation = Q.multiply({ ...b.spin, w: 0 }, b.q);
  const eighth: number = (b.time - a.time) / 16;
  const value = (key: keyof Rotation): number =>
    (a.q[key] + b.q[key]) / 2 + eighth * (from[key] - to[key]);
  return Q.normalize({
    x: value("x"),
    y: value("y"),
    z: value("z"),
    w: value("w"),
  });
}
