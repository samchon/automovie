import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGoal } from "../../../compose/internal/prepareHumanLegGoal";
import { prepareLiveHumanLegGoal as prepareLegGoal } from "../../../compose/internal/prepareLiveHumanLegGoal";
import { humanFootHeading } from "../../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";

/**
 * Prepare bearing-leg goals for an exercise anchored to its stance.
 *
 * The entry heading is in degrees. A pose on another support is returned
 * unchanged.
 */
export function prepareWorkoutKeptFeet(
  context: Pick<IAutoMovieMotionHumanActionContext, KeepContext>,
  kind: IAutoMovieMotionHumanWorkoutKind,
  yaw: number,
): (placed: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  function bears(
    side: AutoMovieHumanSide,
    how: IAutoMovieMotionHumanWorkoutKind.ISupport["kind"],
  ): boolean {
    return (
      kind.anchor === "stance" &&
      kind.supports.some(
        (support: IAutoMovieMotionHumanWorkoutKind.ISupport): boolean =>
          support.part === (side === "left" ? "leftFoot" : "rightFoot") &&
          support.kind === how,
      )
    );
  }
  // A side that bears both ways is planted.
  const plants: Record<AutoMovieHumanSide, boolean> = {
    left: kind.strides !== true && bears("left", "plant"),
    right: kind.strides !== true && bears("right", "plant"),
  };
  const planted: readonly AutoMovieHumanSide[] = (
    ["left", "right"] as const
  ).filter((side: AutoMovieHumanSide): boolean => plants[side]);
  const pivots: readonly AutoMovieHumanSide[] = (
    ["left", "right"] as const
  ).filter((side: AutoMovieHumanSide): boolean => bears(side, "pivot"));
  const plans: IPlan[] = [...planted, ...pivots].map(
    (side: AutoMovieHumanSide): IPlan => {
      const stance: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      };
      return plants[side]
        ? {
            side,
            kind: "plant",
            goal: prepareHumanLegGoal(context.body, side, stance, true),
          }
        : {
            side,
            kind: "pivot",
            at: prepareHumanFootPoint(context.body, side, "mtp")()(stance),
            heading: humanFootHeading(stance.rotation),
            goal: prepareLegGoal(context.body, side),
            pivot: prepareHumanFootPivotPlacement(context.body, side, {
              type: "socket",
              socket: "mtp",
            }),
          };
    },
  );
  return (
    placed: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    if (plans.length === 0) return placed;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...placed.limbs };
    for (const plan of plans) {
      const side: AutoMovieHumanSide = plan.side;
      const goal: IAutoMovieHumanLimbGoal =
        plan.kind === "plant"
          ? plan.goal(placed)
          : plan.goal(
              placed,
              plan.pivot(plan.at, plan.heading + (placed.yaw - yaw), 0),
              true,
            );
      if (side === "left") limbs.leftLeg = goal;
      else limbs.rightLeg = goal;
    }
    return { ...placed, limbs };
  };
}

/**
 * Fixed entry geometry needed by each support's actual contact rule.
 */
type IPlan = IPlan2 & Plan;

/**
 * The alternatives of `Plan`'s site.
 */
type Plan = IPlan3 | IPlan4;

/**
 * The record of `IPlan4`'s site.
 */
interface IPlan4 {
  /**
   * A turn about the metatarsophalangeal contact.
   */
  kind: "pivot";
  /**
   * The fixed contact in world metres.
   */
  at: IAutoMovieVector3;
  /**
   * The entry heading in degrees.
   */
  heading: number;
  /**
   * The leg's goal reader, from the posture, the placement and whether the
   * foot is planted.
   */
  goal: ReturnType<typeof prepareLegGoal>;
  /**
   * The foot turned about the contact, from its place and heading.
   */
  pivot: ReturnType<typeof prepareHumanFootPivotPlacement>;
}

/**
 * The record of `IPlan3`'s site.
 */
interface IPlan3 {
  /**
   * An unturned plant.
   */
  kind: "plant";
  /**
   * The fixed entry placement's goal reader, with its current-root knee
   * hint.
   */
  goal: ReturnType<typeof prepareHumanLegGoal>;
}

/**
 * The record of `IPlan2`'s site.
 */
type IPlan2 = {
  /**
   * The bearing leg.
   */
  side: AutoMovieHumanSide;
};

/**
 * The alternatives of `KeepContext`'s site.
 */
type KeepContext = "body" | "entry";
