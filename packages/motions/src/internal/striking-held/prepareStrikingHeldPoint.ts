import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readStrikingHeldWristOffset } from "./readStrikingHeldWristOffset";

/**
 * Read the world point the requested number of metres behind the tool's
 * working point.
 */
export function prepareStrikingHeldPoint(
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number = 0,
): (frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame) => IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = readStrikingHeldWristOffset(tool, back);
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      frame.point,
      AutoMovieCoreQuaternion.rotateVector(frame.rotation, offset),
    );
}
