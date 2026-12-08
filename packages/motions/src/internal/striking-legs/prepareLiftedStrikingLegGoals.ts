import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { StrikingLegGoalSide } from "./StrikingLegGoalSide";
import type { ISlide } from "./prepare-lifted-striking-leg-goals/ISlide";
import { prepareStrikingLegGoal } from "./prepareStrikingLegGoal";
import { readStrikingLegBendOffset } from "./readStrikingLegBendOffset";

/**
 * Reuse each foot attitude as its ankle moves and its bearing contact changes.
 */
export function prepareLiftedStrikingLegGoals(
  body: IAutoMovieMotionHumanBody,
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  sliding?: AutoMovieHumanSide,
): (
  rises: Record<AutoMovieHumanSide, number>,
  planted: Record<AutoMovieHumanSide, boolean>,
  slide?: ISlide,
) => Pick<IAutoMovieMotionHumanPosture["limbs"], StrikingLegGoalSide> {
  const left = lift("left");
  const right = lift("right");
  const slidesLeft: boolean = sliding === "left";
  const slidesRight: boolean = sliding === "right";
  function lift(
    side: AutoMovieHumanSide,
  ): (
    rise: number,
    planted: boolean,
    slide: ISlide | undefined,
  ) => IAutoMovieHumanLimbGoal {
    const ankle: IAutoMovieVector3 = { ...feet[side].ankle };
    const rotation: IAutoMovieQuaternion = { ...feet[side].rotation };
    const offset: IAutoMovieVector3 = readStrikingLegBendOffset(body, rotation);
    const contact: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "mtp",
    )();
    return (rise, planted, slide): IAutoMovieHumanLimbGoal => {
      const point: IAutoMovieVector3 = {
        x: slide === undefined ? ankle.x : ankle.x + slide.x,
        y: rise === 0 ? ankle.y : ankle.y + rise,
        z: slide === undefined ? ankle.z : ankle.z + slide.z,
      };
      return prepareStrikingLegGoal(
        point,
        AutoMovieEngineVector3.add(point, offset),
        { ...rotation },
        planted,
        planted ? { ...contact } : undefined,
      );
    };
  }
  return (rises, planted, slide) => ({
    leftLeg: left(rises.left, planted.left, slidesLeft ? slide : undefined),
    rightLeg: right(
      rises.right,
      planted.right,
      slidesRight ? slide : undefined,
    ),
  });
}
