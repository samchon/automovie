import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../hand-kinematics/prepareHumanHandAlignment";
import type { IToolWork } from "./IToolWork";
import { toolTangent } from "./toolTangent";

/**
 * Lay a held tool's line on a world axis with its working point on the work.
 *
 * The hand's own guide square to the line turns toward a world direction, so
 * the hand takes the least turn about the axis that the direction asks.
 *
 * @param held The tool's unit line toward its working point and the hand's
 *   guide square to it, both hand frame; the working point from the grip
 *   socket, hand frame, metres; the work point, world metres; and the
 *   performer's forward, the guide at a pole.
 * @returns The working pose for an axis and a direction to turn the guide toward.
 */
export function prepareToolPosed(held: {
  line: IAutoMovieVector3;
  guide: IAutoMovieVector3;
  tip: IAutoMovieVector3;
  on: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}): (axis: IAutoMovieVector3, turned: IAutoMovieVector3) => IToolWork {
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment({ normal: held.line, forward: held.guide });
  return (axis: IAutoMovieVector3, turned: IAutoMovieVector3): IToolWork => {
    const rotation: IAutoMovieQuaternion = align({
      normal: axis,
      forward: toolTangent(turned, axis, held.forward),
    });
    return {
      axis,
      grip: AutoMovieCoreVector3.subtract(
        held.on,
        AutoMovieCoreQuaternion.rotateVector(rotation, held.tip),
      ),
      rotation,
    };
  };
}
