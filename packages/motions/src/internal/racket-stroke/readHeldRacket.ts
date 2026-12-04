import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";
import { StrikingHeldFrame } from "../../striking/internal/StrikingHeldFrame";

/** Read the face point and perpendicular face and shaft axes of a held racket. */
export function readHeldRacket(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  implement: string,
): IAutoMovieMotionHumanStrikingHeld.ITool {
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    implement,
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool =
    StrikingHeldFrame.read(held, {
      tip: "face",
      edge: "face",
      from: "grip",
    });
  const point: ReturnType<typeof prepareHumanHeldPoint> =
    prepareHumanHeldPoint(held);
  return {
    ...tool,
    axis: point("sweetSpot").direction,
    edge: point("face").direction,
  };
}
