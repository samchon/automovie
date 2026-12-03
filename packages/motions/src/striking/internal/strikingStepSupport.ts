import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";

/*
 * Read the support that survives a cut before choosing the next swing. Keep the
 * displayed bearing placement and lower each airborne foot's baseline to the
 * same floor. The first beat can then move from its actual cut placement to a
 * real touchdown. Ordinary steps and cuts with both feet down need no
 * correction.
 * Parameter context: The incoming step's body and displayed entry state.
 * Returns: The inherited support and ground placements, in world metres, or
 * undefined when neither a step nor a punch was cut with an airborne foot.
 */
export function strikingStepSupport(
  context: IAutoMovieMotionHumanActionContext,
): strikingStepSupport.ISupport | undefined {
  const { body, entry } = context;
  const from: IAutoMovieMotionHumanEntryState["from"] = entry.from;
  if (
    from === undefined ||
    (from.family !== "step" && from.family !== "punch") ||
    from.share >= 1
  )
    return undefined;
  const { left, right } = entry.feet;
  if (left.planted && right.planted) return undefined;
  const bearing: AutoMovieHumanSide | undefined = left.planted
    ? "left"
    : right.planted
      ? "right"
      : undefined;

  // The lower of the heel and ball is the sole's floor contact height.
  const heels: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPoint>>
  > = {
    left: prepareHumanFootPoint(body, "left", "heel")(),
    right: prepareHumanFootPoint(body, "right", "heel")(),
  };
  const balls: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPoint>>
  > = {
    left: prepareHumanFootPoint(body, "left", "ball")(),
    right: prepareHumanFootPoint(body, "right", "ball")(),
  };
  function soleHeight(
    side: AutoMovieHumanSide,
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ): number {
    return Math.min(heels[side](foot).y, balls[side](foot).y);
  }
  const floor: number =
    bearing === undefined ? 0 : soleHeight(bearing, entry.feet[bearing]);
  const landings: strikingStepSupport.ISupport["landings"] = {};
  for (const side of ["left", "right"] as const) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (foot.planted) continue;
    landings[side] = {
      ankle: {
        ...foot.ankle,
        y: foot.ankle.y + floor - soleHeight(side, foot),
      },
      rotation: foot.rotation,
    };
  }
  const rise: Record<AutoMovieHumanSide, number> = {
    left: left.ankle.y - (landings.left?.ankle.y ?? left.ankle.y),
    right: right.ankle.y - (landings.right?.ankle.y ?? right.ankle.y),
  };
  return {
    bearing,
    landings,
    prepareRise: (
      side: AutoMovieHumanSide,
      touchdown: number,
    ): ((t: number) => number) =>
      strikingStepSupport.prepareSettle(rise[side], touchdown),
  };
}

/*
 * The support a striking action inherits from an interrupted step.
 */
export namespace strikingStepSupport {
  /*
   * How far a landing foot still hangs above its landing: the step's rise,
   * lowered on a minimum-jerk share until the touchdown.
   * Parameter rise: The foot's height above its landing at the cut, metres.
   * Parameter touchdown: The touchdown's seconds.
   * Returns: For the seconds since the cut, metres.
   */
  export function prepareSettle(
    rise: number,
    touchdown: number,
  ): (t: number) => number {
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number =>
      touchdown <= t ? 0 : rise * (1 - share(t / touchdown));
  }

  /*
   * The ground contact and pending touchdowns inherited from an interrupted
   * step, in world metres on the incoming action's local clock.
   */
  export interface ISupport {
    /*
     * The foot on the ground at the cut, if one bears.
     */
    bearing: AutoMovieHumanSide | undefined;

    /*
     * The floor-height placement for each foot still airborne at the cut.
     */
    landings: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >;

    /*
     * Height above the landing placement, metres, at local seconds before the
     * foot's touchdown second, and zero from touchdown on.
     * Parameter side: The foot.
     * Parameter touchdown: The foot's touchdown second.
     * Returns: The height at local seconds.
     */
    prepareRise(
      side: AutoMovieHumanSide,
      touchdown: number,
    ): (t: number) => number;
  }
}
