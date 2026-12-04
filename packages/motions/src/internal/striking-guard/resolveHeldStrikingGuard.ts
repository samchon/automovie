import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingStance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { StrikingLegGoals } from "../../striking/internal/StrikingLegGoals";
import { StrikingStance } from "../../striking/internal/StrikingStance";

/** Compose the held pose about its floor center, retaining the entry joint angles where the stance leaves them alone. */
export function resolveHeldStrikingGuard(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanStrikingStance.IStance,
  centre: IAutoMovieVector3,
  entry: IAutoMovieMotionHumanPosture["joints"] = {},
): IAutoMovieMotionHumanPosture {
  const to: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    StrikingStance.feet(body, stance, centre);
  const heading: number = StrikingStance.heading(stance);
  const root: IAutoMovieVector3 = { x: centre.x, y: 0, z: centre.z };

  // The entry's angles under the stance's own, the neck and the head
  // turned back by half the body's turn from the line, as the guard law
  // sets them at `set`.
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry,
    ...StrikingStance.joints(entry),
  };
  const faced: number = -Math.max(
    -StrikingStance.FACING,
    Math.min(StrikingStance.FACING, 0.5 * (heading - stance.line)),
  );
  const neck: readonly [number, number, number] = joints.neck ?? [0, 0, 0];
  const head: readonly [number, number, number] = joints.head ?? [0, 0, 0];
  const lowered: IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(
    body,
  )(HUMAN_POSTURE_KNEE)({
    root: {
      ...root,
      y: StrikingStance.prepareSink(body)(root, heading, {
        left: to.left.ankle,
        right: to.right.ankle,
      }),
    },
    yaw: heading,
    pitch: 0,
    roll: 0,
    joints: {
      ...joints,
      neck: [neck[0], neck[1], faced],
      head: [head[0], head[1], faced],
    },
    limbs: StrikingLegGoals.prepare(body, to)(),
  });
  return {
    ...lowered,
    limbs: {
      ...lowered.limbs,
      ...StrikingStance.prepareGuard(body, { lead: stance.lead })(lowered),
    },
  };
}
