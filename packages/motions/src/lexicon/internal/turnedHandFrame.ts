import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A hand frame turned about a line through a point: its point carried round
 * the line and its rotation turned with it, so a tool held on the line stays
 * on it.
 * Parameter frame: The hand frame.
 * Parameter through: A point of the line, world metres.
 * Parameter axis: The line's unit direction.
 * Parameter degrees: The turn.
 * Returns: The turned frame; the frame itself for no turn.
 */
export function turnedHandFrame(
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  through: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  degrees: number,
): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  if (degrees === 0) return frame;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    axis,
    degrees,
  );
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
}
