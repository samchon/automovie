import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { readStrikingHeldEdgeDirection } from "./readStrikingHeldEdgeDirection";
import { readStrikingHeldWristOffset } from "./readStrikingHeldWristOffset";

/**
 * Bind the tool-local point and basis before aligning to the requested world
 * axis and perpendicular edge.
 */
export function prepareStrikingHeldHandOffset(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  axis: IAutoMovieVector3,
  edge: IAutoMovieVector3,
) => (at: IAutoMovieVector3) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const local: IAutoMovieVector3 = readStrikingHeldWristOffset(tool, back);
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface({ normal: tool.axis, forward: tool.edge });
  return (axis: IAutoMovieVector3, edge: IAutoMovieVector3) => {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
    const rotation: IAutoMovieQuaternion = align({
      normal: along,
      forward: readStrikingHeldEdgeDirection(along, edge),
    });
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      local,
    );
    return (at: IAutoMovieVector3): IAutoMovieMotionHumanStrikingHeld.IHandFrame => ({
      rotation: { ...rotation },
      point: AutoMovieEngineVector3.subtract(at, offset),
    });
  };
}
