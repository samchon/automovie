import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStrikingRollHand } from "../prepareStrikingRollHand";
import { prepareDepth } from "./prepareDepth";

/** Admit and place the held tool at its insertion depth on this posture. */
export function prepareGrip(
  context: IAutoMovieMotionHumanActionContext,
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const inward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.normalize(socket.normal),
    -1,
  );
  const read: ReturnType<typeof prepareStrikingRollHand> = prepareStrikingRollHand(
    context,
    tool,
    0,
    inward,
    0,
  );
  const depth: ReturnType<typeof prepareDepth> = prepareDepth(mechanism);
  return (posture, ratio): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
    read(
      AutoMovieCoreVector3.add(
        socket.point,
        AutoMovieCoreVector3.scale(inward, depth(ratio)),
      ),
      posture,
    );
}
