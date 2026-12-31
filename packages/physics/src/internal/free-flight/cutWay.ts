import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { listRateJumps } from "./listRateJumps";

/** Greatest turn of one piece, radians. Beyond it a cubic quaternion loses its length. */
const WIDEST: number = (2 * Math.PI) / 3;

/**
 * Tell where a movement has to be cut so that one cubic follows each part within an error.
 *
 * A parabola is a cubic itself. What turns by `a` in a piece at a distance `r` is missed by at most
 * `r a⁴ / 384`, and a quaternion of half that turn by an angle of `a⁴ / 3072`. So the number of
 * pieces follows from the turn at once. A body whose parts move is cut at each picture.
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
): readonly number[] {
  const { start, end, step, read } = way;
  const state: Float64Array = new Float64Array(STATE);
  const shape = fixed ?? new Float64Array(15);
  const marks: readonly number[] = [
    start,
    ...listRateJumps(body, way).filter((second) => second < end),
    end,
  ];
  return marks.flatMap((to, index) => {
    if (index === 0) return [to];
    const from: number = marks[index - 1];
    const seconds: number = to - from;
    const [speed, lever]: readonly number[] = [from, to].reduce<readonly number[]>(
      ([fast, far], second) => {
        read(second, state);
        if (!fixed) body.read(second, shape);
        return [
          Math.max(
            fast,
            Math.sqrt(state[10] * state[10] + state[11] * state[11] + state[12] * state[12]),
          ),
          Math.max(
            far,
            Math.sqrt(shape[0] * shape[0] + shape[1] * shape[1] + shape[2] * shape[2]),
          ),
        ];
      },
      [0, 0],
    );
    const turn: number = speed * seconds;
    const count: number = Math.ceil(
      Math.max(
        1,
        turn / WIDEST,
        turn * AutoMovieGeometryMath.pow(1 / (3072 * angle), 1 / 4),
        turn * AutoMovieGeometryMath.pow(lever / (384 * distance), 1 / 4),
        body.stands(from, to) ? 0 : seconds / PICTURE,
        seconds / step,
      ),
    );
    return Array.from({ length: count }, (_, piece) =>
      piece + 1 === count ? to : from + (seconds * (piece + 1)) / count,
    );
  });
}
