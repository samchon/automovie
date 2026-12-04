import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { StrikingLegGoalSide } from "./StrikingLegGoalSide";
import type { IStrikingLegSeed } from "./IStrikingLegSeed";
import { prepareStrikingLegSeed } from "./prepareStrikingLegSeed";
import { prepareStrikingLegGoal } from "./prepareStrikingLegGoal";

/**
 * Bind ankle, knee hint and contact geometry for both feet. Both plant by
 * default, and each reading owns its goal records.
 */
export function prepareStrikingLegGoals(
  body: IAutoMovieMotionHumanBody,
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  planted: Record<AutoMovieHumanSide, boolean> = { left: true, right: true },
): () => Pick<IAutoMovieMotionHumanPosture["limbs"], StrikingLegGoalSide> {
  const left: IStrikingLegSeed = prepareStrikingLegSeed(body, "left", feet.left, planted.left);
  const right: IStrikingLegSeed = prepareStrikingLegSeed(body, "right", feet.right, planted.right);
  // Each goal owns its records, as the goals it replaces did.
  function own(seed: IStrikingLegSeed): IAutoMovieHumanLimbGoal {
    return prepareStrikingLegGoal(
      { ...seed.point },
      { ...seed.bend },
      { ...seed.rotation },
      seed.planted,
      seed.contact === undefined ? undefined : { ...seed.contact },
    );
  }
  return (): Pick<IAutoMovieMotionHumanPosture["limbs"], StrikingLegGoalSide> => ({
    leftLeg: own(left),
    rightLeg: own(right),
  });
}
