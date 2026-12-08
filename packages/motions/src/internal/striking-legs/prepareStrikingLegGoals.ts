import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { IStrikingLegSeed } from "./IStrikingLegSeed";
import type { StrikingLegGoalSide } from "./StrikingLegGoalSide";
import { prepareStrikingLegGoal } from "./prepareStrikingLegGoal";
import { prepareStrikingLegSeed } from "./prepareStrikingLegSeed";

/**
 * Bind ankle, knee hint and contact geometry for both feet. Both plant by
 * default, and each reading owns its goal records.
 */
export function prepareStrikingLegGoals(
  body: IAutoMovieMotionHumanBody,
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  planted: Record<AutoMovieHumanSide, boolean> = { left: true, right: true },
): () => Record<StrikingLegGoalSide, IAutoMovieHumanLimbGoal> {
  const left: IStrikingLegSeed = prepareStrikingLegSeed(
    body,
    "left",
    feet.left,
    planted.left,
  );
  const right: IStrikingLegSeed = prepareStrikingLegSeed(
    body,
    "right",
    feet.right,
    planted.right,
  );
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
  return (): Record<StrikingLegGoalSide, IAutoMovieHumanLimbGoal> => ({
    leftLeg: own(left),
    rightLeg: own(right),
  });
}
