import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { readStrikingHeldEdgeDirection } from "./readStrikingHeldEdgeDirection";

/**
 * Use the hand's grip socket, wrist-to-knuckle axis and little-finger side as
 * the bare effector.
 */
export function createBareStrikingTool(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanStrikingHeld.ITool {
  const grip: IAutoMovieMotionHumanHand.IFrame = prepareOffset(
    body,
    side,
    "grip",
  )();
  const axis: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  return {
    side,
    tip: { x: 0, y: 0, z: 0 },
    axis,
    edge: readStrikingHeldEdgeDirection(
      axis,
      AutoMovieEngineVector3.scale(grip.forward, -1),
    ),
    rolls: false,
    length: 0,
    span: null,
  };
}
