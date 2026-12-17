import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkFacingYaw,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { performAidWalk } from "../../../internal/mobility-aids/performAidWalk";
import { performRouteWithStop } from "../../../internal/travel-actions/performRouteWithStop";
import { performSideShuffle } from "../../../internal/travel-actions/performSideShuffle";
import { performWindowedTravel } from "../../../internal/travel-actions/performWindowedTravel";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanNavigation } from "../../../primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation";

/**
 * Starts, stops, turns and changes of direction on a level floor.
 *
 * Every action enters standing on both feet and keeps the author's seconds. To
 * chain into another action without a pause:
 *
 * - Leave `wait` and `hold` at zero, and cut at `arrive` or `lastFootfall`
 *   straight into the next action instead of a neutral
 *   `AutoMovieMotionHumanEveryday.stand`.
 * - Keep a lowered body moving with {@link crouchWalk}, and lay a gaze, a gesture
 *   or a ball over the travel with `AutoMovieMotionHumanChain.over`.
 */
export namespace AutoMovieMotionHumanLocomotion {
  /**
   * Walk from station to station with a cane, crutch or walker.
   *
   * The hand closes on the standing aid at `aidReady`. The aid lands at
   * `aidPlantN`, and the foot opposite the aid steps first. The held prop follows
   * the hand. Give a station a `brace` to load the planted aid at `aidLoadN`
   * before the first step and to unload it at `aidUnloadN`.
   *
   * @param context The aid, its hand and the stations.
   * @returns The prepared walk.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC7057469/
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC7506684/
   * @mechanics delegated
   */
  export function aidWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performAidWalk(context);
  }

  /** A fixed travel window on the action clock. */
  export interface IWindow {
    /**
     * Seconds allowed for the motion to settle, positive.
     * @exclusiveMinimum 0
     */
    seconds: number;

    /**
     * Seconds at the entry before movement, 0 when omitted.
     * @minimum 0
     */
    wait?: number;

    /**
     * Extra seconds after the deadline, 0 when omitted.
     * @minimum 0
     */
    hold?: number;
  }

  /** Level travel from the standing entry to the last supplied ground point. */
  export interface ITravel
    extends IWindow,
      Pick<
        IAutoMovieMotionHumanStep.IMeasureLocomote,
        "speed" | "face" | "stride" | "armSwing" | "elbows" | "profile"
      > {
    /** Walk, run forward or move backward facing independently of travel. */
    mode: "walk" | "run" | "backpedal";

    /** Ordered ground points after the entry, in world metres. */
    path: readonly [IAutoMovieVector3, ...IAutoMovieVector3[]];

    /**
     * Heading during travel. Omission selects path facing. For backpedal,
     * path facing keeps the entry yaw.
     */
    facing?:
      | "path"
      | IAutoMovieMotionHumanWalkFacingYaw
      | IAutoMovieMotionFrameTargetWorld;
  }

  /** A walk across a floor with gaps and solids. */
  export interface INavigate
    extends
      Omit<ITravel, "mode" | "path">,
      AutoMovieMotionHumanNavigation.IWalkPath {}

  /** A stepped turn about the entry stance. */
  export interface ITurnInPlace extends IWindow {
    /**
     * Final heading, in degrees about world +Y from +Z, or a fixed world
     * point whose position sets the bearing from the entry root.
     */
    facing:
      | IAutoMovieMotionHumanWalkFacingYaw
      | IAutoMovieMotionFrameTargetWorld;
  }

  /** One sideways step and follow at an authored cadence. */
  export interface ISideShuffle {
    /** Lateral stance displacement in world metres, with zero vertical component. */
    travel: IAutoMovieVector3;

    /**
     * Seconds from the nearer foot's lift to its plant, positive.
     * @exclusiveMinimum 0
     */
    leadSeconds: number;

    /**
     * Seconds from that plant to the following foot's plant, positive.
     * @exclusiveMinimum 0
     */
    followSeconds: number;

    /**
     * Seconds to hold the final stance, 0 when omitted.
     * @minimum 0
     */
    hold?: number;
  }

  /** A walk with an authored pelvis lowering during travel. */
  export interface ICrouchWalk
    extends
      IWindow,
      Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "via" | "arrivalFacing"> {
    /**
     * Mean pelvis displacement during the gait, negative, in hip heights.
     * @exclusiveMaximum 0
     */
    pelvis: number;

    /** A walking pace, slow when omitted. */
    pace?: IAutoMovieMotionHumanGait.WalkPace;
  }

  /** A route with one timed intermediate stop before the final destination. */
  export interface IRouteWithStop
    extends Pick<
      IAutoMovieMotionHumanBase.IRoute,
      "target" | "via" | "arrivalFacing" | "pace"
    > {
    /** Floor frame reached and held before departure on the second leg. */
    stop: IAutoMovieMotionFrameTarget;

    /**
     * Seconds allowed for the first leg and its stop, positive.
     * @exclusiveMinimum 0
     */
    firstSeconds: number;

    /**
     * Seconds allowed for the second leg and its final stance, positive.
     * @exclusiveMinimum 0
     */
    secondSeconds: number;
  }

  /**
   * Start from rest, travel the authored route and settle at the destination.
   *
   * The first foot leaves at `move`, and the body stands by `hold`. The gait
   * publishes its foot events and `arrive`. Choose a `profile` for the walk of a
   * child, an older adult, a pregnant or a prosthetic walker, and stage the body
   * with matching proportions.
   *
   * @param context The mode, the route, the pace, the facing and the window.
   * @returns The prepared travel, decisive at `arrive`.
   * @mechanics delegated
   */
  export function travel(
    context: IAutoMovieMotionHumanActionContext<ITravel>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { seconds, wait, hold, ...route }: ITravel = context.params;
    return performWindowedTravel(
      context,
      { seconds, wait, hold },
      AutoMovieMotionHumanStep.locomote({
        ...route,
        start: "move",
        end: "hold",
      }),
    );
  }

  /**
   * Walk to a floor point round the gaps and solids of its floor.
   *
   * @param context The floor, the destination and the options of {@link travel}.
   * @returns The prepared walk, decisive at `arrive`.
   * @mechanics delegated
   */
  export function navigate(
    context: IAutoMovieMotionHumanActionContext<INavigate>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { seconds, wait, hold, floor, to, ...gait }: INavigate =
      context.params;
    return performWindowedTravel(
      context,
      { seconds, wait, hold },
      AutoMovieMotionHumanStep.locomote({
        ...gait,
        mode: "walk",
        path: [to],
        within: floor,
        start: "move",
        end: "hold",
      }),
    );
  }

  /**
   * Change heading with steps in place and hold the final stance.
   *
   * @param context The heading or the point faced, and the window.
   * @returns The prepared turn, decisive at `arrive`.
   * @mechanics delegated
   */
  export function turnInPlace(
    context: IAutoMovieMotionHumanActionContext<ITurnInPlace>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performWindowedTravel(
      context,
      context.params,
      AutoMovieMotionHumanStep.locomote({
        mode: "walk",
        facing: context.params.facing,
        turn: "step",
        start: "move",
        end: "hold",
      }),
    );
  }

  /**
   * Move sideways and recover the original stance without crossing the feet.
   *
   * The foot nearer the direction of travel moves first. The other lifts at
   * `follow` and closes the step at `step1`.
   *
   * @param context The displacement and the seconds of both steps.
   * @returns The prepared shuffle, decisive at `step1`.
   * @mechanics delegated
   */
  export function sideShuffle(
    context: IAutoMovieMotionHumanActionContext<ISideShuffle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performSideShuffle(context);
  }

  /**
   * Walk low during travel and settle back into a standing stance.
   *
   * @param context The route, the pelvis lowering, the pace and the window.
   * @returns The prepared walk, decisive at `arrive`.
   * @mechanics delegated
   */
  export function crouchWalk(
    context: IAutoMovieMotionHumanActionContext<ICrouchWalk>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { seconds, wait, hold, pelvis, pace, ...route }: ICrouchWalk =
      context.params;
    return performWindowedTravel(
      context,
      { seconds, wait, hold },
      AutoMovieMotionHumanBase.travel({
        ...route,
        pace: pace ?? "slow",
        gait: { bob: { mean: pelvis, amplitude: 0 } },
        start: "move",
        end: "hold",
      }),
    );
  }

  /**
   * Travel to an intermediate floor frame, stop, and depart at `resume`.
   *
   * The first leg passes `via`. The gait numbers its footfalls across both legs.
   *
   * @param context The stop, the destination and the seconds of both legs.
   * @returns The prepared route, decisive at `arrive` on the destination.
   * @mechanics delegated
   */
  export function routeWithStop(
    context: IAutoMovieMotionHumanActionContext<IRouteWithStop>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performRouteWithStop(context);
  }
}
