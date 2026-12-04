import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";
import { HUMAN_FREEDOM_CHOICE_EXACT } from "../../posture/internal/HUMAN_FREEDOM_CHOICE_EXACT";
import { prepareStrikingReachMiss } from "./prepareStrikingReachMiss";

/**
 * Try candidate poses in authored order, accepting the first exact fit or the
 * least miss. Reject an empty usable set.
 */
export function readBestStrikingRoll(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  candidates: readonly (() => IAutoMovieMotionHumanStrikingHeld.IHandFrame)[],
  back: number,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const miss: ReturnType<typeof prepareStrikingReachMiss> = prepareStrikingReachMiss(
    context,
    tool,
    back,
  );
  let chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame | undefined;
  let least: number = Infinity;
  for (const candidate of candidates) {
    if (least <= HUMAN_FREEDOM_CHOICE_EXACT) break;
    const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = candidate();
    const missed: number = miss(frame, posture);
    if (missed < least - HUMAN_FREEDOM_CHOICE_EXACT) {
      least = missed;
      chosen = frame;
    }
  }
  if (chosen === undefined) throw new Error("A tool pose has no candidate");
  return chosen;
}
