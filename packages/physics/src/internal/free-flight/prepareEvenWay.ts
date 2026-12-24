import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightWay } from "./IFlightWay";

/** Give the movement of a body whose centre of mass runs a parabola and whose turning stays as it is. */
export function prepareEvenWay(
  gravity: IAutoMovieVector3,
  state: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const first: IAutoMovieQuaternion = {
    x: state[3],
    y: state[4],
    z: state[5],
    w: state[6],
  };
  return {
    start,
    end,
    knots: [],
    read: (second, out): void => {
      const seconds: number = second - start;
      for (const [axis, pull] of [gravity.x, gravity.y, gravity.z].entries()) {
        out[axis] = state[axis] + seconds * (state[7 + axis] + (seconds * pull) / 2);
        out[7 + axis] = state[7 + axis] + seconds * pull;
        out[10 + axis] = state[10 + axis];
      }
      const { x, y, z, w } = Quaternion.multiply(
        Quaternion.fromAxisAngleVector({
          x: state[10] * seconds,
          y: state[11] * seconds,
          z: state[12] * seconds,
        }),
        first,
      );
      out.set([x, y, z, w], 3);
    },
  };
}
