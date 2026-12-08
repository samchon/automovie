import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkFacingYaw,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanNavigation,
} from "../authoring/AutoMovieMotionHumanNavigation";
import {
  prepareHumanCrouchedTravel,
} from "../internal/travel-actions/prepareHumanCrouchedTravel";
import {
  prepareHumanNavigatedTravel,
} from "../internal/travel-actions/prepareHumanNavigatedTravel";
import {
  prepareHumanRouteWithStop,
} from "../internal/travel-actions/prepareHumanRouteWithStop";
import {
  prepareHumanSideShuffle,
} from "../internal/travel-actions/prepareHumanSideShuffle";
import {
  prepareHumanTiptoeTravel,
} from "../internal/travel-actions/prepareHumanTiptoeTravel";
import {
  prepareHumanTravelAction,
} from "../internal/travel-actions/prepareHumanTravelAction";
import {
  prepareHumanTurnInPlace,
} from "../internal/travel-actions/prepareHumanTurnInPlace";

/**
 * Level-floor starts, stops, turns and changes of travel direction.
 *
 * Pass a template and its parameters to `AutoMovieMotionHumanChain.play`.
 */
export namespace AutoMovieMotionHumanLocomotion {
  /** A fixed travel window on the action clock. */
  export interface IWindow {
    /** Seconds allowed for the motion to settle, positive. */
    seconds: number;

    /** Seconds at the entry before movement, 0 when omitted. */
    wait?: number;

    /** Extra seconds after the deadline, 0 when omitted. */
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

  /** A walk on a prepared horizontal navigation mesh. */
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

    /** Seconds from the nearer foot's lift to its plant, positive. */
    leadSeconds: number;

    /** Seconds from that plant to the following foot's plant, positive. */
    followSeconds: number;

    /** Seconds to hold the final stance, 0 when omitted. */
    hold?: number;
  }

  /** A walk with an authored pelvis lowering during travel. */
  export interface ICrouchWalk
    extends
      IWindow,
      Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "via" | "arrivalFacing"> {
    /** Mean pelvis displacement during the gait, negative, in hip heights. */
    pelvis: number;

    /** A walking pace, slow when omitted. */
    pace?: IAutoMovieMotionHumanGait.WalkPace;
  }

  /** A walk on the balls of the feet, the heels never set down. */
  export interface ITiptoe
    extends
      IWindow,
      Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "via" | "arrivalFacing"> {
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

    /** Seconds allowed for the first leg and its stop, positive. */
    firstSeconds: number;

    /** Seconds allowed for the second leg and its final stance, positive. */
    secondSeconds: number;
  }

  /**
   * Start from rest, travel the authored route and settle at the destination.
   *
   * A bend over 90 degrees stops at its waypoint. Path-facing travel then
   * steps into the outgoing heading before departing. An out-and-back route
   * makes a 180-degree reversal this way. A numeric backpedal speed above
   * the body's backward walk limit selects a run. Named backpedal paces walk.
   *
   * In walk mode, choose a body profile for toddler, child, older adult,
   * prosthetic, pregnancy or obesity gait. Omitting speed uses the cohort's
   * comfortable pace. The plan cites the gait measurements it uses.
   * Stage the body with the proportions and resting posture of the performer.
   *
   * All windows are fixed action seconds. `move` opens the travel window
   * and `hold` marks its deadline. Foot events and ground contacts come
   * from the gait. A stand can take over at the end.
   *
   * @param context The occurrence and its level, planted standing entry.
   * @returns The prepared travel and its final standing hold.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an incompatible entry,
   *   `parameter` for a nonpositive window or a gait outside its range,
   *   `parameter` on `end` when settlement is later than the deadline, and
   *   `reach` on a blocked route, as the stepping command reports.
   *   A profile can also refuse on its cohort axis or on `profile` when
   *   selected for a run or backpedal.
   * @mechanics delegated
   */
  export function travel(
    context: IAutoMovieMotionHumanActionContext<ITravel>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanTravelAction(context);
  }

  /**
   * Walk the route returned by a prepared obstacle-clearance mesh.
   *
   * Query the mesh once for `from` and `to`, then step its waypoints with
   * {@link travel}. Place the performer at `from` and include the gait's
   * lateral clearance when preparing the mesh. The resulting motion uses
   * the same windows and gait events as an authored route.
   *
   * @param context The occurrence with its prepared mesh and floor endpoints.
   * @returns The prepared walk around obstructions on the mesh.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on the mesh's endpoint or
   *   connectivity axis when it cannot route. `parameter` on `path` for
   *   coincident endpoints or `links` when the path needs a separately
   *   authored crossing. Also inherits {@link travel}'s refusals.
   * @mechanics delegated
   */
  export function navigate(
    context: IAutoMovieMotionHumanActionContext<INavigate>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanNavigatedTravel(context);
  }

  /**
   * Change heading with steps in place and hold the final stance.
   *
   * The turn starts at `move` and settles by `hold` in fixed action seconds.
   * A turn emits the gait's foot events and `arrive`. An unchanged heading
   * holds the entry pose. A stand can take over at the end.
   *
   * @param context The occurrence and its level, planted standing entry.
   * @returns The prepared turn and its contacts.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an incompatible entry,
   *   `parameter` for invalid phase lengths, or `parameter` on `end`
   *   when the turn needs more time than the window allows.
   * @mechanics delegated
   */
  export function turnInPlace(
    context: IAutoMovieMotionHumanActionContext<ITurnInPlace>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanTurnInPlace(context);
  }

  /**
   * Move sideways and recover the original stance without crossing feet.
   *
   * The foot nearer the direction of travel moves first. The other lifts
   * at `follow` and closes the step at `step1`. These timings are fixed
   * action seconds. Use a positive hold to show the completed stance before
   * the end. A stand can take over at the end.
   *
   * @param context The occurrence and its planted standing entry on level ground.
   * @returns The prepared shuffle with separate plants for the two feet.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an incompatible entry,
   *   `parameter` for an invalid phase length or a zero horizontal travel.
   * @mechanics delegated
   */
  export function sideShuffle(
    context: IAutoMovieMotionHumanActionContext<ISideShuffle>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanSideShuffle(context);
  }

  /**
   * Walk low during travel and settle back into a standing stance.
   *
   * The authored negative pelvis displacement replaces the ordinary vertical
   * oscillation. The gait eases into and out of that displacement at its
   * own starts and stops. It places footsteps between the route's floor
   * frames and emits `arrive` by the `hold` deadline. The route frames
   * are read when `move` opens. A stand can take over at the end.
   *
   * @param context The occurrence with its standing entry and low route.
   * @returns The prepared crouch-walk, with the walking gait's events and contacts.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `pelvis` when
   *   nonnegative. The window and route can also refuse as in
   *   {@link travel} and {@link AutoMovieMotionHumanBase.travel}.
   * @mechanics delegated
   */
  export function crouchWalk(
    context: IAutoMovieMotionHumanActionContext<ICrouchWalk>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanCrouchedTravel(context);
  }

  /**
   * Tiptoe along the route on the balls of the feet and settle into a stance.
   *
   * Each foot lands and stays on its ball with the heel held 25° off the floor
   * about the toes' joint (provisional, missing: a measured heel rise of adult
   * voluntary toe walking), and the arms are held close with the elbows bent
   * 30° (the sneak's carriage). The gait places footsteps between the route's
   * floor frames at the `pace` (slow when absent) and emits `arrive` by the
   * `hold` deadline. The route frames are read when `move` opens. A stand can
   * take over at the end.
   *
   * @param context The occurrence with its standing entry and route.
   * @returns The prepared tiptoe walk, with the walking gait's events and
   *   contacts.
   * @throws {AutoMovieMotionHumanRefusal} As {@link travel} and
   *   {@link AutoMovieMotionHumanBase.travel} refuse the window and route.
   * @mechanics delegated
   */
  export function tiptoe(
    context: IAutoMovieMotionHumanActionContext<ITiptoe>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanTiptoeTravel(context);
  }

  /**
   * Travel to an intermediate floor frame, stop, and depart at a fixed cue.
   *
   * The first leg passes `via` and settles at `stop`. Its remaining
   * seconds hold that stance. `resume` opens the second leg from there,
   * and `arrive` marks the final destination. Frame headings set each
   * arrival unless `arrivalFacing` selects the path. The gait numbers
   * footfalls across both legs. A stand can take over at the end.
   *
   * @param context The occurrence, standing entry, route and fixed leg deadlines.
   * @returns The prepared two-leg route and its contacts.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a nonpositive
   *   leg window, on `pass.at` when the first leg needs more time, or on
   *   `to` when the second does. The route also inherits the entry and
   *   gait refusals of {@link AutoMovieMotionHumanBase.travel}.
   * @mechanics delegated
   */
  export function routeWithStop(
    context: IAutoMovieMotionHumanActionContext<IRouteWithStop>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanRouteWithStop(context);
  }
}
