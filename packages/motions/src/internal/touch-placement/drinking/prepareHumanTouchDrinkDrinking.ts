import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TOUCH_DRINK_LEAN } from "./HUMAN_TOUCH_DRINK_LEAN";
import { HUMAN_TOUCH_DRINK_LEAN_STEP } from "./HUMAN_TOUCH_DRINK_LEAN_STEP";
import type { IHumanDrinkingPool } from "../../../compose/internal/IHumanDrinkingPool";
import { humanDrinkingArmRefused } from "./humanDrinkingArmRefused";
import { humanDrinkingLeanMisses } from "./humanDrinkingLeanMisses";
import { humanTouchDrinkHolds } from "./humanTouchDrinkHolds";
import { prepareHumanDrinkingArmNearer } from "./prepareHumanDrinkingArmNearer";
import { prepareHumanDrinkingLeanLeast } from "./prepareHumanDrinkingLeanLeast";
import { prepareHumanTouchEffectorAxis } from "../prepareHumanTouchEffectorAxis";
import { prepareHumanTouchEffectorLocal } from "../prepareHumanTouchEffectorLocal";
import { prepareHumanTouchLaidRest } from "../prepareHumanTouchLaidRest";
import { prepareHumanTouchUprightFacings } from "../prepareHumanTouchUprightFacings";

/*
 * The facing and the lean the arm brings the vessel at: the least lean toward
 * the face, in `LEAN_STEP` degrees up to `LEAN`, at which a candidate
 * facing's fitted arm drinks (`admitted`), with the facing whose hand meets
 * the vessel's axis best. Leans are tried every `COARSE` degrees, then every
 * `LEAN_STEP` inside the first bracket that admits one, which returns the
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
 * elbow's hint the arm was admitted with; or, when no lean up to `LEAN` and no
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
    prepareHumanDrinkingArmNearer(HUMAN_TOUCH_DRINK_LEAN_STEP);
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
              `up to ${HUMAN_TOUCH_DRINK_LEAN} degrees and no turn of it within ${pool.span} degrees either way of head on${pool.sides > 1 ? ` on any of the ${pool.sides} sides of its rim` : ""}`,
              kept,
            ),
    };
  };
}

/*
 * One side's search: what it drinks with, or the refusal, and the nearest arm
 * of the sides tried so far.
 */
interface IDrinking {
  drink: IAutoMovieMotionHumanTouchDrink.IDrink | undefined;
  nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
  refused: ReturnType<typeof humanDrinkingArmRefused> | undefined;
}

/*
 * One lean's trial: what it drinks with, the least miss of the drinking arms it
 * tried and the nearest arm so far.
 */
interface ITrial {
  found: IAutoMovieMotionHumanTouchDrink.IDrink | undefined;
  miss: number | undefined;
  kept: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
}

/*
 * The leans of `drinking`'s search (`admitted`), each screened arm kept where
 * it is the nearest so far.
 */
function prepareTrial(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  nearer: ReturnType<typeof prepareHumanDrinkingArmNearer>,
  axisOf: ReturnType<typeof prepareHumanTouchEffectorAxis>,
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  level: number,
  after: IAutoMovieMotionHumanTouchDrink.IAfter | undefined,
  { read, bounds, span, admits }: IHumanDrinkingPool,
): (
  lean: number,
  nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined,
) => ITrial {
  // The vessel's axis in the hand: the effector's along axis, which an
  // upright lay stands on the leaned axis.
  const axis: IAutoMovieVector3 = prepareHumanTouchEffectorLocal(
    body,
    side,
  )(effector).forward;

  // The vessel's axis read on the hand's anatomical axes, for the refusal.
  const anatomy: string = `(fingers ${AutoMovieEngineVector3.dot(axis, axisOf("fingers")).toFixed(2)}, palm ${AutoMovieEngineVector3.dot(axis, axisOf("palm")).toFixed(2)}, thumb ${AutoMovieEngineVector3.dot(axis, axisOf("thumb")).toFixed(2)})`;
  const laid: ReturnType<typeof prepareHumanTouchLaidRest> =
    prepareHumanTouchLaidRest(body, side, effector, "up", "upright");
  const facings: readonly IAutoMovieVector3[] =
    prepareHumanTouchUprightFacings(span, side)(place.normal, level);
  // The fitted-arm reader on the posture the search is made on.
  const reader: ReturnType<typeof read> = read(posture);
  return (
    lean: number,
    nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined,
  ): ITrial => {
    let kept: IAutoMovieMotionHumanDrinkingArm.INearest | undefined = nearest;
    let miss: number | undefined;
    let best: IAutoMovieVector3 | undefined;
    let selected: IAutoMovieHumanLimbGoal | undefined;
    let reference: IAutoMovieHumanLimbReference | undefined;
    let tilt: number = Infinity;
    for (const facing of facings) {
      // A wrist no reaching elbow in the drinking range can place is
      // refused before any fit (`AutoMovieMotionHumanSwivelBound.admits`).
      const wrist: IAutoMovieHumanLimbGoal = laid(
        posture,
        place,
        hint,
        facing,
        undefined,
        lean,
      );
      if (!admits(wrist.point)) continue;

      // Each facing's arm is hinted inside the drinking range: the hint moved
      // to the nearest swivel whose shoulder lies in it, kept where it does
      // (`AutoMovieMotionHumanDrinkingSwivel`); the drinking phase keeps it.
      const candidate: IAutoMovieHumanLimbGoal = {
        ...wrist,
        bend: bounds(wrist.point, hint),
      };
      const improves: (
        arm: IAutoMovieMotionHumanDrinkingArm.IArm,
      ) => boolean = prepareImproves(tilt);
      const arm: ReturnType<typeof reader> = reader(
        candidate,
        false,
        axis,
        improves,
      );
      kept = nearer(
        kept,
        arm,
        `at a lean of ${lean} degrees facing (${facing.x.toFixed(2)}, ${facing.z.toFixed(2)}) with the vessel's axis ${anatomy} in the hand`,
      );
      miss = humanDrinkingLeanMisses(miss, arm);
      // Two tilts within the joints' tolerance (the resolution a fit meets
      // a rotation to) are one, so a rounding-sized difference between a
      // hand's fit and its mirror's never chooses another facing.
      if (improves(arm)) {
        tilt = arm.tilt;
        best = facing;
        selected = candidate;
        reference = arm.reference;
      }

      // A tilt is an angle, never below 0, and a later facing replaces the
      // best only below it by the tolerance, so none can replace a tilt
      // within it of 0.
      if (tilt <= AutoMovieEngineRomTolerance) break;
    }
    if (best === undefined || selected === undefined)
      return { found: undefined, miss, kept };
    const shown: IAutoMovieMotionHumanDrinkingArm.IArm = reader(
      reference === undefined ? selected : { ...selected, reference },
      reference === undefined,
      axis,
    );
    // In the drinking phase the hand keeps the facing and the lean while
    // the region moves with the head.
    return {
      found:
        humanTouchDrinkHolds(shown) &&
        (after === undefined ||
          read(after.posture)(
            laid(
              after.posture,
              after.place,
              selected.bend,
              best,
              undefined,
              lean,
            ),
            true,
            axis,
          ).tilt <= HUMAN_TOUCH_DRINK_LEAN_STEP)
          ? { facing: best, lean, tilt: shown.tilt, bend: selected.bend }
          : undefined,
      miss,
      kept,
    };
  };
}

/*
 * Whether an arm drinks with the vessel's axis nearer the asked one than the
 * tilt so far.
 */
function prepareImproves(
  tilt: number,
): (arm: IAutoMovieMotionHumanDrinkingArm.IArm) => boolean {
  const most: number = tilt - AutoMovieEngineRomTolerance;
  return (arm: IAutoMovieMotionHumanDrinkingArm.IArm): boolean =>
    humanTouchDrinkHolds(arm) && arm.tilt < most;
}
