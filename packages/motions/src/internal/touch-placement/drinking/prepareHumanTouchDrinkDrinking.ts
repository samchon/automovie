import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchEffectorAxis } from "../prepareHumanTouchEffectorAxis";
import { HUMAN_DRINKING_LEAN_MOST } from "./HUMAN_DRINKING_LEAN_MOST";
import { HUMAN_DRINKING_LEAN_STEP } from "./HUMAN_DRINKING_LEAN_STEP";
import type { IHumanDrinkingPool } from "./IHumanDrinkingPool";
import { humanDrinkingArmRefused } from "./humanDrinkingArmRefused";
import type { IDrinking } from "./prepare-human-touch-drink-drinking/IDrinking";
import { prepareTrial } from "./prepare-human-touch-drink-drinking/prepareTrial";
import { prepareHumanDrinkingArmNearer } from "./prepareHumanDrinkingArmNearer";
import { prepareHumanDrinkingLeanLeast } from "./prepareHumanDrinkingLeanLeast";

/**
 * The facing and the lean the arm brings the vessel at: the least lean toward
 * the face, in `HUMAN_DRINKING_LEAN_STEP` degrees up to `HUMAN_DRINKING_LEAN_MOST`, at which a candidate
 * facing's fitted arm drinks (`admitted`), with the facing whose hand meets
 * the vessel's axis best. Leans are tried every `COARSE` degrees, then every
 * `HUMAN_DRINKING_LEAN_STEP` inside the first bracket that admits one, which returns the
 * least admitting lean when admission holds at every lean above the least
 * one: the elbow drops as the vessel leans toward the face, so a lean that
 * admits an arm is not followed by a greater one that does not, within a
 * bracket. Held exactly upright at the lips the vessel asked the elbow up to
 * the shoulder's height with the forearm at its turn's end, whatever its turn
 * about its axis: a drinker tilts the glass at the lips.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector, whose along direction is the vessel's axis.
 * Returns: The search. It takes the posture the arm is solved on; the region;
 * the elbow's hint each candidate starts from, world, moved into the drinking
 * range where it lies outside (`AutoMovieMotionHumanDrinkingSwivel`); where the
 * vessel is held while the drinker drinks, the arrival alone when absent; the
 * preparation on that posture, which a search over several sides of a vessel's
 * rim (`handToFaceVessel`) shares; and the nearest arm of the sides tried
 * before, none when absent. It returns the facing, the lean, the tilt and the
 * elbow's hint the arm was admitted with; or, when no lean up to `HUMAN_DRINKING_LEAN_MOST` and no
 * facing holds a drinking arm, the refusal of the nearest arm of every side
 * tried; and that nearest arm.
 */
export function prepareHumanTouchDrinkDrinking(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): (
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  after: IAutoMovieMotionHumanTouchDrink.IAfter | undefined,
  pool: IHumanDrinkingPool,
  nearest?: IAutoMovieMotionHumanDrinkingArm.INearest,
) => IDrinking {
  const nearer: ReturnType<typeof prepareHumanDrinkingArmNearer> =
    prepareHumanDrinkingArmNearer(HUMAN_DRINKING_LEAN_STEP);
  const axisOf: ReturnType<typeof prepareHumanTouchEffectorAxis> =
    prepareHumanTouchEffectorAxis(side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
    hint: IAutoMovieVector3,
    after: IAutoMovieMotionHumanTouchDrink.IAfter | undefined,
    pool: IHumanDrinkingPool,
    nearest?: IAutoMovieMotionHumanDrinkingArm.INearest,
  ): IDrinking => {
    const level: number = Math.hypot(place.normal.x, place.normal.z);
    if (level <= 1e-6)
      return {
        drink: { facing: place.normal, lean: 0, tilt: 0, bend: hint },
        nearest,
        refused: undefined,
      };
    const { found, kept } = prepareHumanDrinkingLeanLeast(
      prepareTrial(
        body,
        side,
        effector,
        nearer,
        axisOf,
        posture,
        place,
        hint,
        level,
        after,
        pool,
      ),
    )(nearest);
    return {
      drink: found,
      nearest: kept,
      refused:
        found !== undefined
          ? undefined
          : humanDrinkingArmRefused(
              side,
              `up to ${HUMAN_DRINKING_LEAN_MOST} degrees and no turn of it within ${pool.span} degrees either way of head on${pool.sides > 1 ? ` on any of the ${pool.sides} sides of its rim` : ""}`,
              kept,
            ),
    };
  };
}
