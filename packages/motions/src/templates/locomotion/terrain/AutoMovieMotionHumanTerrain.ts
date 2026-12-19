import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SUPPORT_SCRAMBLE } from "../../../internal/ground-contact/support-transitions/HUMAN_SUPPORT_SCRAMBLE";
import { HUMAN_SUPPORT_SLIDE_OFF } from "../../../internal/ground-contact/support-transitions/HUMAN_SUPPORT_SLIDE_OFF";
import { performMediumWalk } from "../../../internal/terrain/performMediumWalk";
import { performStairClimb } from "../../../internal/terrain/performStairClimb";
import { performStances } from "../../../internal/terrain/performStances";
import { performTraverse } from "../../../internal/terrain/performTraverse";

/**
 * Crossing ground that is not a plain level floor.
 *
 * Choose {@link mediumWalk} for wind, water or a soft layer, {@link traverse} for
 * uneven ground with a contact frame per step, {@link climbStairs} for a flight,
 * and {@link scramble}, {@link slideOff} or {@link support} when hands, knees or
 * the seat also bear the body.
 */
export namespace AutoMovieMotionHumanTerrain {
  /** A level walk with one or more simultaneous media. */
  export interface IMediumWalk {
    /** The floor destination at the midpoint of the final ankles, in world metres. */
    to: IAutoMovieVector3;

    /** The floor points to pass before the destination, in world metres. */
    via?: readonly IAutoMovieVector3[];

    /** The media along the route. Omit for firm ground with no wind. */
    medium?: readonly IAutoMovieMotionHumanStep.IMedium[];
  }

  /**
   * Walk on a level route with the pace and posture adapted to its media.
   *
   * Water, snow, sand and mud slow the walk, and a soft layer raises each swing
   * over it. To glide on ice, use {@link traverse} with a step's `slide`.
   *
   * @param context The route and its media.
   * @returns The prepared walk, decisive at `arrived` with both feet planted.
   * @see https://doi.org/10.1371/journal.pone.0138105
   * @mechanics delegated
   */
  export function mediumWalk(
    context: IAutoMovieMotionHumanActionContext<IMediumWalk>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performMediumWalk(context);
  }

  /**
   * Transfer body weight through an ordered sequence of supported stances.
   *
   * Each stance names the parts that bear and may set its duration and its
   * event. Parts that reach a new place land before the old ones leave.
   * Stances stated for each side play the side their rule picks.
   *
   * @param context The stances and the surface they bear on.
   * @returns The prepared sequence, which publishes each stance's event.
   * @mechanics delegated
   */
  export function support(
    context: IAutoMovieMotionHumanActionContext<
      | IAutoMovieMotionHumanBase.ISupportStances
      | IAutoMovieMotionHumanSupport.ISided<IAutoMovieMotionHumanBase.ISupportStances>
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performStances(context);
  }

  /**
   * Scramble onto a ledge over the palms, right knee and left foot.
   *
   * The palms let go at `handsFree`, and the body stands at `stance3`. The six
   * stances take four seconds, provisional.
   *
   * @param context The ledge, entered facing it within reach of its top.
   * @returns The prepared climb.
   * @mechanics delegated
   */
  export function scramble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performStances({
      ...context,
      params: { ...context.params, stances: HUMAN_SUPPORT_SCRAMBLE.stances },
    });
  }

  /**
   * Slide off the edge of a surface, plant both feet on the floor and stand.
   *
   * Enter seated facing away from the edge, both palms planted beside the seat
   * half a forearm and hand's length behind it. Each of the three stances takes
   * one second, provisional.
   *
   * @param context The surface.
   * @returns The prepared descent, which ends standing.
   * @mechanics delegated
   */
  export function slideOff(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performStances({
      ...context,
      params: {
        ...context.params,
        stances: HUMAN_SUPPORT_SLIDE_OFF.stances,
        ends: { kind: "standing" },
      },
    });
  }

  /** One authored footfall or bearing slide on the terrain. */
  export interface ITraverseStep extends Omit<
    IAutoMovieMotionHumanBase.IFootfall,
    "leave" | "time"
  > {
    /**
     * Seconds from the previous landing, or from entry for the first step.
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** The contact sequence and exit hold of a terrain traversal. */
  export interface ITraverse {
    /** Footfalls in execution order, each starting when the previous one ends. */
    steps: readonly [ITraverseStep, ...ITraverseStep[]];

    /**
     * Seconds to hold the final stance, greater than zero.
     * @exclusiveMinimum 0
     */
    settle: number;

    /** Swing clearance in metres. Omit for the walking swing's default. */
    lift?: number;

    /**
     * The fixed terrain prop that carries all plants, including the stance at
     * entry. Omit for level ground.
     */
    on?: string;
  }

  /**
   * Traverse terrain over authored footfalls, then hold the last stance.
   *
   * Give each footfall's contact frame its +Y along the surface normal and its
   * +Z along the foot's heading, so a slope, a curb or a stepping stone has its
   * own height and tilt. Put every plant on one terrain prop. Set a step's
   * `slide` to glide on ice with the foot still bearing.
   *
   * Each step publishes `footfall1`, `footfall2` and on.
   *
   * @param context The footfalls with their seconds, the terrain and the hold.
   * @returns The prepared traversal, decisive at `arrived`, the last landing.
   * @mechanics delegated
   */
  export function traverse(
    context: IAutoMovieMotionHumanActionContext<ITraverse>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performTraverse(context);
  }

  /**
   * Climb a flight of stairs up or down, ending on the last tread.
   *
   * Enter standing before the first nosing. Climb step over step, or step by step
   * with both feet on each tread as a child or an elder does. Name a `rail` to
   * slide one hand along it until the final stance. Use a climbing template for a
   * ladder and `AutoMovieMotionHumanStep.over` for a single obstacle.
   *
   * The climb publishes `toeOff<n>` and `treadContact<n>` per step from 1.
   *
   * @param context The flight, the pattern, the lead, the prop, the rail and the
   *   manner.
   * @returns The prepared climb, decisive at `arrived`, the last landing.
   * @see Mian, Narici, Minetti and Baltzopoulos 2007, Gait Posture 26:463
   * @mechanics delegated
   */
  export function climbStairs(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClimbStairs.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performStairClimb(context);
  }
}
