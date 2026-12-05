import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanOperateInsert, IAutoMovieMotionHumanStrikingHeld, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareStrikingRollHand } from "../prepareStrikingRollHand";

import { prepareDepth as operateInsertPrepareDepth } from "./prepareDepth";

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
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(socket.normal),
    -1,
  );
  const read: ReturnType<typeof prepareStrikingRollHand> = prepareStrikingRollHand(
    context,
    tool,
    0,
    inward,
    0,
  );
  const depth: ReturnType<typeof operateInsertPrepareDepth> = operateInsertPrepareDepth(mechanism);
  return (posture, ratio): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
    read(
      AutoMovieEngineVector3.add(
        socket.point,
        AutoMovieEngineVector3.scale(inward, depth(ratio)),
      ),
      posture,
    );
}
