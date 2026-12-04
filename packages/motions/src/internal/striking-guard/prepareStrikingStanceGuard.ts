import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingStance,
} from "@automovie/interface";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { readStrikingGuardBones } from "../striking-actions/readStrikingGuardBones";
import { prepareStrikingGuard } from "./prepareStrikingGuard";

/** Prepare the trunk demand and its glove goals from the same posed reader. */
export function prepareStrikingStanceGuard(
  body: IAutoMovieMotionHumanBody,
  stance: Pick<IAutoMovieMotionHumanStrikingStance.IStance, "lead">,
  drop: Partial<Record<AutoMovieHumanSide, number>> = {},
  style?: IAutoMovieMotionHumanGuard.Style,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareGuardResult> {
  const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
    StrikingBody.prepareTrunk(body, readStrikingGuardBones(body));
  const guard: ReturnType<typeof prepareStrikingGuard> =
    prepareStrikingGuard(body, stance, drop, style);
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): Pick<IAutoMovieMotionHumanPosture["limbs"], PrepareGuardResult> =>
    guard(trunk(posture, projection));
}

type PrepareGuardResult = "leftArm" | "rightArm";
