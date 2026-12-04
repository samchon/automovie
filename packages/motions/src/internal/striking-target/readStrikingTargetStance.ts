import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingTarget } from "@automovie/interface";
import type { IStrikingEntryPlacement } from "./IStrikingEntryPlacement";
import { STRIKING_STANCE } from "../striking-actions/STRIKING_STANCE";
import { readStrikingEntryLead } from "./readStrikingEntryLead";

/** Read the center and forward direction implied by the entered posture. */
export function readStrikingTargetStance(
  entry: IStrikingEntryPlacement,
): IAutoMovieMotionHumanStrikingTarget.IStance {
  const forward = AutoMovieEngineVector3.fromHeading(entry.posture.yaw);
  const staggered: boolean =
    Math.abs(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          entry.feet.left.ankle,
          entry.feet.right.ankle,
        ),
        forward,
      ),
    ) > 0.05;
  const yaw: number =
    entry.posture.yaw +
    (staggered ? (readStrikingEntryLead(entry) === "left" ? STRIKING_STANCE.turn : -STRIKING_STANCE.turn) : 0);
  return {
    centre: {
      x: (entry.feet.left.ankle.x + entry.feet.right.ankle.x) / 2,
      y: 0,
      z: (entry.feet.left.ankle.z + entry.feet.right.ankle.z) / 2,
    },
    forward: AutoMovieEngineVector3.fromHeading(yaw),
  };
}
