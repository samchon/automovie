import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand frame turned about a line through a point: its point carried round
 * the line and its rotation turned with it, so a tool held on the line stays
 * on it.
 * Parameter through: A point of the line, world metres.
 * Parameter axis: The line's unit direction.
 * Returns: The turned frame of a hand frame and a turn in degrees; the frame
 * itself for no turn.
 */
export function prepareTurnedHandFrame(
  through: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  degrees: number,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const turnAboutAxis: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    degrees: number,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    if (degrees === 0) return frame;
    const turn: IAutoMovieQuaternion = turnAboutAxis(degrees);
    return {
      point: AutoMovieEngineVector3.add(
        through,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(frame.point, through),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
      ),
    };
  };
}
