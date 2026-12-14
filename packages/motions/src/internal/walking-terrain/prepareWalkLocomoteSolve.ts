import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import type { IWalkLocomoteSwingPlaces } from "../locomotion/IWalkLocomoteSwingPlaces";
import type { IWalkPostureSettled } from "../locomotion/IWalkPostureSettled";
import { WALK_REACH_FADE } from "../locomotion/WALK_REACH_FADE";
import { walkReachPrepareSwing } from "../locomotion/walkReachPrepareSwing";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import type { IWalkStepFootScheduled } from "../walk-step-schedule/IWalkStepFootScheduled";
import type { IWalkLocomoteSolveContext } from "./IWalkLocomoteSolveContext";
import type { IWalkLocomoteSwingsSwing } from "./IWalkLocomoteSwingsSwing";
import { type IWalkReachGround } from "./IWalkReachGround";
import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./WALK_LOCOMOTE_LOWERING_TOLERANCE";
import type { IPlanned } from "./prepare-walk-locomote-solve/IPlanned";
import type { IReach } from "./prepare-walk-locomote-solve/IReach";
import type { ISwing } from "./prepare-walk-locomote-solve/ISwing";
import type { PrepareWalkSolve } from "./prepare-walk-locomote-solve/PrepareWalkSolve";
import type { Ranged } from "./prepare-walk-locomote-solve/Ranged";
import type { WalkSolve } from "./prepare-walk-locomote-solve/WalkSolve";
import { leaving } from "./prepare-walk-locomote-solve/leaving";
import { prepareFlexion } from "./prepare-walk-locomote-solve/prepareFlexion";
import { prepareReach } from "./prepare-walk-locomote-solve/prepareReach";
import { walkLocomoteGroundScheduled } from "./walkLocomoteGroundScheduled";

/**
 * Prepare the legs' solve: both legs' range readers, the footfalls taken in
 * place at the arrival, and each running swing's departure excess, how far
 * its leg's reach moves the stance it leaves, settled at its toe-off.
 * @param context What the legs read of the walk's plan.
 * @param swings Every swing of the plan.
 * @param places Each footfall's position among the ordered swings.
 * @returns The solve of the legs at a second.
 */
export function prepareWalkLocomoteSolve(
  context: IWalkLocomoteSolveContext,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
): PrepareWalkSolve {
  const { body, gait, steps }: IWalkLocomoteSolveContext = context;
  const leftRanged: Ranged = walkReachPrepareSwing(body, "left");
  const rightRanged: Ranged = walkReachPrepareSwing(body, "right");
  function settle(t: number): IWalkReachGround {
    return context.ground.settle(t, {
      left: steps.foot("left", t),
      right: steps.foot("right", t),
    });
  }
  const flexion: (
    swing: IWalkLocomoteSwingsSwing,
    read: ISwing["read"],
  ) => number | undefined = prepareFlexion(context);
  const prepared: readonly ISwing[] = swings
    .map(
      (
        swing: IWalkLocomoteSwingsSwing,
      ): Pick<ISwing, "read" | "excess"> &
        Pick<IPlanned, "swing" | "ranged"> => {
        const ranged: Ranged =
          swing.side === "left" ? leftRanged : rightRanged;
        const read: ISwing["read"] = context.reached(swing.side, swing);
        // A foot already airborne at the cut needs its reach from entry,
        // just as a runner does from toe-off. Fading in the limit from a
        // fictitious plant can take the hip past extension and snap it back.
        return {
          swing,
          ranged,
          read,
          excess:
            gait.swing > 1 || swing.off === 0
              ? leaving(ranged, settle(swing.off), read(0))
              : undefined,
        };
      },
    )
    .map(
      (each): IPlanned => ({
        ...each,
        flexion: flexion(each.swing, each.read),
      }),
    )
    .map(
      ({ swing, ranged, ...own }: IPlanned): ISwing => ({
        ...own,
        // Each swing's floor-clearing lift, the one search of a swing's read,
        // solved at knots AutoKnots places over the swing's ratio (Vitenti et
        // al. 2024, arXiv:2412.13423) to the lowering's millimetre
        // (`walkLocomoteLowering.TOLERANCE`), knots forced at the edges of the reach
        // ranges' fades (`walkReach.FADE`), where the ranges' rule changes, and
        // read between them from a knot trajectory (`prepareHumanSampledTrajectory`); a
        // read then raises the foot only by what still sinks (closed form).
        lift: prepareHumanSampledTrajectory({
          start: 0,
          end: 1,
          marks: [WALK_REACH_FADE, 1 - WALK_REACH_FADE],
          sample: (ratio: number): number[] => [
            ranged(
              settle(swing.off + ratio * (swing.on - swing.off)),
              own.read(ratio),
              undefined,
              undefined,
              undefined,
              own.flexion,
            ).lift,
          ],
          tolerance: {
            kind: "absolute",
            absolute: WALK_LOCOMOTE_LOWERING_TOLERANCE,
          },
          step: HUMAN_ARM_TRAJECTORY_STEP / (swing.on - swing.off),
        }),
        // The bounds fade in from the stance left, which a turning pelvis can
        // leave outside them; the stance reached is settled inside them, so a
        // walk's swing keeps them to its landing. A turn in place, or a
        // footfall taken in place at the arrival, lands with the leg folded
        // under the turning body, where those ranges and the stance's rockers
        // disagree: it fades both, so it lands on the stance it reaches.
        fades:
          // A runner transfers from a folded flight leg to the landing
          // rocker. Let the stance own the endpoint before its sole bears.
          gait.swing > 1 ||
          steps.inPlace === true ||
          steps.stances.some(
            (stance: IAutoMovieMotionHumanWalkSteps.IStance): boolean =>
              stance.inPlace === true &&
              stance.side === swing.side &&
              stance.start === swing.on,
          ),
      }),
    );
  const reachedLeft: IReach = prepareReach(
    "left",
    leftRanged,
    places.left,
    prepared,
  );
  const reachedRight: IReach = prepareReach(
    "right",
    rightRanged,
    places.right,
    prepared,
  );
  const scheduled: IReach = (_settled, foot) => walkLocomoteGroundScheduled(
    foot,
  );
  return (legs: readonly AutoMovieHumanSide[]): WalkSolve => {
    const left: IReach = legs.includes("left") ? reachedLeft : scheduled;
    const right: IReach = legs.includes("right") ? reachedRight : scheduled;
    return (t, phase, amount, film): IWalkPostureSettled => {
      const feet: Record<AutoMovieHumanSide, IWalkStepFootScheduled> = {
        left: steps.foot("left", t),
        right: steps.foot("right", t),
      };
      const hips: readonly [number, number, number] = context.pelvis(
        t,
        phase,
        amount,
      );
      const settled: IWalkReachGround = context.ground.settle(
        t,
        feet,
        amount,
        hips,
        film,
      );
      return {
        feet,
        hips,
        settled,
        reached: {
          left: left(settled, feet.left),
          right: right(settled, feet.right),
        },
      };
    };
  };
}
