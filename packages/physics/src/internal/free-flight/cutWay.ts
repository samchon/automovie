import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { afterKnot } from "./afterKnot";
import { boundRoot } from "./boundRoot";
import { listRateJumps } from "./listRateJumps";

/** Greatest turn of one piece, radians. Beyond it a cubic quaternion loses its length. */
const WIDEST: number = (2 * Math.PI) / 3;

/**
 * Tell where a movement has to be cut so that one cubic follows each part within an error.
 *
 * A parabola is a cubic itself. What turns by `a` in a piece at a distance `r` is missed by at most
 * `r a⁴ / 384`, and a quaternion of half that turn by an angle of at most `π a⁴ / 6144`. So the number of
 * pieces follows from the turn at once. With fixed attitude a cubic offset also fits exactly.
 *
 * @param distance Error of the place, metres.
 * @param angle Error of the attitude, radians.
 * @returns Rising seconds with the begin and the end.
 */
export function cutWay(
  body: IFlightBody,
  way: IFlightWay,
  distance: number,
  angle: number,
  fixed?: Float64Array,
  uncertain?: () => void,
  jumps: readonly number[] = listRateJumps(body, way),
): readonly number[] {
  const { start, end, step, read } = way;
  const state: Float64Array = new Float64Array(STATE);
  const shape = fixed ?? new Float64Array(15);
  const marks: number[] = [
    start,
    ...jumps.filter((second) => second < end),
    end,
  ];
  const knots = body.seconds;
  if (knots && knots.length > 2) {
    for (let i = Math.max(1, afterKnot(knots, start)); i < knots.length - 1 && knots[i]! < end; ++i)
      marks.push(knots[i]!);
    marks.sort((a, b) => a - b);
  }
  return marks.flatMap((to, index) => {
    if (index === 0) return [to];
    const from: number = marks[index - 1];
    if (from === to) return [];
    const seconds: number = to - from;
    const [speed, lever]: readonly number[] = [from, to].reduce<readonly number[]>(
      ([fast, far], second) => {
        const side = second === from ? "right" : "left";
        read(second, state, side);
        if (!fixed) body.read(second, shape, side);
        return [
          Math.max(
            fast,
            upperHypot3(state[10], state[11], state[12]),
          ),
          Math.max(
            far,
            upperHypot3(shape[0], shape[1], shape[2]),
          ),
        ];
      },
      [0, 0],
    );
    const pace = way.pace?.(from, to);
    const turn = upperProduct(Math.max(speed, pace && pace.turning < Infinity ? pace.turning : 0), seconds);
    // For a second derivative bounded by M the curve leaves its
    // chord by M h²/8. Each endpoint slope differs from the secant
    // by M h/2, so the Hermite correction costs another M h²/8.
    let fit = 0;
    if (!pace || !(pace.turning < Infinity && pace.twist < Infinity)) uncertain?.();
    const still = body.stands(from, to);
    const cubic = way.cubicCentre || way.pull !== undefined;
    // Between two shape knots a fixed rotation is a constant linear
    // map of the cubic offset. Subtract it from the cubic centre once.
    if (cubic && body.cubicCentre && speed === 0 && pace?.turning === 0 && pace.twist === 0 &&
        step >= seconds) return [to];
    if (pace && (!still || pace.twist > 0 || !cubic)) {
      // A cubic centre cancels exactly from the interpolation error.
      // The stated rate of an exponential rotation can differ from
      // its derivative by E. The endpoint weights add at most E h/4
      // times the lever for position, or E h/8 for the quaternion.
      const error = pace.rateError ?? 0;
      if (!cubic || lever > 0 || !still) {
        const root = boundRoot(body, cubic ? { ...pace, acceleration: 0 } : pace, from, to);
        const rate = upperProduct(error, lever);
        if (root.acceleration < Infinity && rate < Infinity)
          fit = seconds * (Math.sqrt(root.acceleration / (4 * distance)) + rate / (4 * distance));
        else uncertain?.();
        // Hermite reproduces the carrier translation and the midpoint
        // quadratic of the rotating offset. The two value remainders
        // cost J h³/24 together and the endpoint slopes another J h³/32.
        if (fit > 1 && still && lever === 0 && error === 0 && way.offsetJerk) {
          const jerk = way.offsetJerk(from, to);
          const h = upperSum(to, -from);
          // Round 7/96 up to 1/8. Keep the acceleration subdivision
          // unless the entire span fits without a cut.
          if (jerk < Infinity) {
            const change = upperProduct(h, upperProduct(h, upperProduct(h, jerk)));
            if (change < Infinity && change <= 8 * distance) fit = 0;
          }
        }
      }
      // A unit quaternion has |q''| <= |angular acceleration|/2 + |angular speed|²/4.
      // Normalising a vector within e of q costs at most pi e radians of rotation.
      const bend = pace.twist / 2 + pace.turning * pace.turning / 4;
      if (pace.twist > 0) {
        if (bend < Infinity && error < Infinity) {
          const angular = seconds * (Math.sqrt(Math.PI * bend / (4 * angle)) + Math.PI * error / (8 * angle));
          // At most two radians keeps the same quaternion hemisphere.
          // Hermite's fourth derivative remainder is M h^4 / 384.
          // Use 4 in place of pi for the rotation after normalization.
          let fits = false;
          if (angular > 1 && fit <= 1 && turn <= 2 && error === 0 && way.attitudeFourth) {
            const fourth = way.attitudeFourth(from, to);
            const h = upperSum(to, -from);
            const square = upperProduct(h, h);
            const change = upperProduct(fourth, upperProduct(square, square));
            fits = fourth < Infinity && change < Infinity && change <= 64 * angle && change < 384;
          }
          if (!fits) fit = Math.max(fit, angular);
        } else uncertain?.();
      }
    }
    const count: number = Math.ceil(
      Math.max(
        1,
        fit * (1 + SPARE),
        turn / WIDEST,
        turn * AutoMovieGeometryMath.pow(Math.PI / (6144 * angle), 1 / 4),
        turn * AutoMovieGeometryMath.pow(lever / (384 * distance), 1 / 4),
        still ? 0 : seconds / PICTURE,
        seconds / step,
      ),
    );
    return Array.from({ length: count }, (_, piece) =>
      piece + 1 === count ? to : from + (seconds * (piece + 1)) / count,
    );
  });
}
