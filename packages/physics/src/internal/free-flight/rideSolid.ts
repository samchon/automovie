import {
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "../influence/FRAME";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { readMoveFrame } from "../influence/readMoveFrame";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { placeMove } from "./placeMove";

/**
 * Give the movement of a body that stays at one place of a solid.
 *
 * @param state About the centre of mass at the begin. Its speeds are not read.
 */
export function rideSolid(
  solid: AutoMoviePhysicsInfluencePreparing.IMove,
  state: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const read = (
    second: number,
  ): { readonly place: IAutoMovieVector3; readonly attitude: IAutoMovieQuaternion } => {
    const own: Float64Array = new Float64Array(7);
    placeMove(solid, second, own, 0);
    return {
      place: { x: own[0], y: own[1], z: own[2] },
      attitude: { x: own[3], y: own[4], z: own[5], w: own[6] },
    };
  };
  const first = read(start);
  const back: IAutoMovieQuaternion = Quaternion.inverse(first.attitude);
  const lever: IAutoMovieVector3 = Quaternion.rotateVector(
    back,
    Vector.subtract({ x: state[0], y: state[1], z: state[2] }, first.place),
  );
  const held: IAutoMovieQuaternion = Quaternion.multiply(back, {
    x: state[3],
    y: state[4],
    z: state[5],
    w: state[6],
  });
  const frame: Float64Array = new Float64Array(FRAME);
  return {
    start,
    end,
    knots: [...new Set(listFrameSeconds(solid, start, end))].filter((second) => second > start && second < end).sort(
      (a, b) => a - b,
    ),
    step: standsWithin(solid, start, end) ? Infinity : PICTURE,
    read: (second, out): void => {
      const { place, attitude } = read(second);
      const far: IAutoMovieVector3 = Quaternion.rotateVector(attitude, lever);
      const now: IAutoMovieQuaternion = Quaternion.multiply(attitude, held);
      readMoveFrame(solid, second, frame, 0, second < end ? "right" : "left");
      const [a, b, c]: [number, number, number] = [
        frame[15],
        frame[16],
        frame[17],
      ];
      out.set([
        place.x + far.x,
        place.y + far.y,
        place.z + far.z,
        now.x,
        now.y,
        now.z,
        now.w,
        frame[12] + b * far.z - c * far.y,
        frame[13] + c * far.x - a * far.z,
        frame[14] + a * far.y - b * far.x,
        a,
        b,
        c,
      ]);
    },
  };
}
