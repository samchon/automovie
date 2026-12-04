import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBalance,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { placeHumanRoot } from "../body-placement/placeHumanRoot";
import { prepareHumanBalanceShift } from "../balance-reading/prepareHumanBalanceShift";
import { prepareHumanPostureCorrection } from "../walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareHumanTrunkBalance } from "../../everyday/internal/prepareHumanTrunkBalance";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";

/**
 * Prepare the requested correction for a grounded touch. The stance is already
 * written when the correction reads it. The arm reaches its fixed site from the
 * corrected body, and the existing hip or lumbar balance owner sees that arm's
 * geometric demand when it places the mass.
 *
 * A hip correction's shift, a search (`humanBalanceShift`), is solved here on
 * the stance as written at knots AutoKnots places over the window (Vitenti et
 * al. 2024, arXiv:2412.13423; `prepareHumanSampledTrajectory`), each of the clock's
 * instants inside it a knot, and read between those knots from a knot trajectory
 * (`prepareHumanKnotTrajectory`, a minimum-jerk path after Flash and Hogan 1985, J.
 * Neurosci. 5(7):1688), so a read searches nothing.
 * Parameter body: The canonical body.
 * Parameter window: The admitted action-local balance window.
 * Parameter side: The working arm.
 * Parameter arm: The arm's working goal on the current stance.
 * Parameter clock: The touch's clock, whose instants are knots of the shift.
 * Parameter written: The stance as written before the correction, composed once
 * here for a hip correction.
 * Returns: The correction, or none when balance does not apply.
 */
export function touchBalance(
  body: IAutoMovieMotionHumanBody,
  window: IAutoMovieMotionHumanBalance.Window,
  side: AutoMovieHumanSide,
  arm: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal,
  clock: IAutoMovieMotionClock,
  written: () => IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanTouchStance.ICorrection | undefined {
  if (window === null) return undefined;
  const key: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
  const weightAt: ReturnType<typeof HumanPhysics.prepareWeightAt> =
    HumanPhysics.prepareWeightAt(window);
  function weighed(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      limbs: { ...posture.limbs, [key]: arm(posture) },
    };
  }
  function moved(
    posture: IAutoMovieMotionHumanPosture,
    back: number,
  ): IAutoMovieMotionHumanPosture {
    return placeHumanRoot(posture, {
      point: { x: 0, y: 0, z: -back },
      yaw: 0,
    });
  }
  if (window.by === "trunk") {
    // The lumbar correction, solved at the knots on the stance as written
    // there and read from their trajectory (`prepareHumanPostureCorrection`).
    const trunk: ReturnType<typeof prepareHumanTrunkBalance> =
      prepareHumanTrunkBalance(body);
    const stance: IAutoMovieMotionHumanActionPlan = written();
    const trajectory: ReturnType<typeof prepareHumanPostureCorrection> =
      prepareHumanPostureCorrection(
        (t: number): IAutoMovieMotionHumanPosture => stance.posture(t),
        window,
        clock.instants.map(
          (instant: IAutoMovieMotionClock["instants"][number]): number =>
            instant.time,
        ),
        (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const weight: number = weightAt(t);
          return weight === 0
            ? posture
            : {
                ...posture,
                joints: trunk(weighed(posture), weight).joints,
              };
        },
        {
          root: HUMAN_BALANCE_TOLERANCE,
          angle: AutoMovieEngineRomTolerance,
          step: HUMAN_ARM_TRAJECTORY_STEP,
        },
      );
    return {
      channel: "trunk",
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => trajectory(posture, t),
    };
  }
  // The hip shift, on the stance as written there, at knots AutoKnots
  // places over the window (Vitenti et al. 2024, arXiv:2412.13423) to the
  // balance search's own resolution (`HUMAN_BALANCE_TOLERANCE`), a knot at
  // each of the clock's instants, where the touch's phase changes.
  const stance: IAutoMovieMotionHumanActionPlan = written();
  const balance = prepareHumanBalanceShift(body);
  const shift: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: window.start,
    end: window.end,
    marks: clock.instants.map(
      (instant: IAutoMovieMotionClock["instants"][number]): number =>
        instant.time,
    ),
    sample: (t: number): number[] => {
      const at: IAutoMovieMotionHumanPosture = weighed(stance.posture(t));
      return [
        balance(
          (back: number): IAutoMovieMotionHumanPosture => moved(at, back),
        ),
      ];
    },
    tolerance: { kind: "absolute", absolute: HUMAN_BALANCE_TOLERANCE },
    step: HUMAN_ARM_TRAJECTORY_STEP,
  });
  return {
    channel: "root",
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const back: number = shift(t)[0]! * weightAt(t);
      return back === 0
        ? posture
        : { ...posture, root: moved(posture, back).root };
    },
  };
}
