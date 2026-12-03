import type { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkFacingYaw,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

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
  export interface INavigate extends Omit<ITravel, "mode" | "path"> {
    /** The prepared query for this walkable floor and the body's clearance. */
    mesh: Pick<AutoMovieEngineNavigationMesh.IPrepared, "route">;

    /** The standing entry's floor site in world metres, on the mesh. */
    from: IAutoMovieVector3;

    /** The final floor site in world metres, on the mesh. */
    to: IAutoMovieVector3;
  }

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
    extends IWindow,
      Pick<IAutoMovieMotionHumanBase.IRoute, "target" | "via" | "arrivalFacing"> {
    /** Mean pelvis displacement during the gait, negative, in hip heights. */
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
   */
  export function travel(
    context: IAutoMovieMotionHumanActionContext<ITravel>,
  ): IAutoMovieMotionHumanPrepared {
    const phases: TravelClock = travelClock(context, context.params);
    const { seconds: _seconds, wait: _wait, hold: _hold, ...request }: ITravel =
      context.params;
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: STAND_AT_END,
      phases,
      base: AutoMovieMotionHumanStep.locomote(context, {
        ...request,
        phases,
        start: "move",
        end: "hold",
      }),
      parts: [],
    });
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
   */
  export function navigate(
    context: IAutoMovieMotionHumanActionContext<INavigate>,
  ): IAutoMovieMotionHumanPrepared {
    const { mesh, from, to, ...window }: INavigate = context.params;
    const routed: ReturnType<AutoMovieEngineNavigationMesh.IPrepared["route"]> =
      mesh.route(from, to);
    if (!routed.success)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: routed.axis,
        value: routed.value,
        reason: `the navigation mesh refused the floor route (${routed.type})`,
        fix: routed.fix,
      });
    const { length, links, waypoints }: AutoMovieEngineNavigationMesh.IRoute =
      routed.value;
    AutoMovieMotionHumanRefusal.Bound.above("path", length, 0, "m");
    AutoMovieMotionHumanRefusal.Bound.within("links", links.length, 0, 0);
    const [, first, ...remaining]: IAutoMovieVector3[] = waypoints;
    return travel({
      ...context,
      params: { ...window, mode: "walk", path: [first!, ...remaining] },
    });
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
   */
  export function turnInPlace(
    context: IAutoMovieMotionHumanActionContext<ITurnInPlace>,
  ): IAutoMovieMotionHumanPrepared {
    const phases: TravelClock = travelClock(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: STAND_AT_END,
      phases,
      base: AutoMovieMotionHumanStep.locomote(context, {
        phases,
        start: "move",
        end: "hold",
        mode: "walk",
        facing: context.params.facing,
        turn: "step",
      }),
      parts: [],
    });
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
   */
  export function sideShuffle(
    context: IAutoMovieMotionHumanActionContext<ISideShuffle>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const { travel, leadSeconds, followSeconds, hold }: ISideShuffle =
      context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "lead" | "follow" | "hold" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: leadSeconds, fixed: true, event: false },
        { name: "follow", length: followSeconds, fixed: true },
        { name: "hold", length: hold ?? 0, fixed: true, event: false },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: STAND_AT_END,
      decisive: "step1",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanStep.shuffle(context, {
          phases,
          travel,
          start: "start",
          end: "follow",
          follow: { type: "step", start: "follow", end: "hold" },
        }),
      ],
    });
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
   */
  export function crouchWalk(
    context: IAutoMovieMotionHumanActionContext<ICrouchWalk>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      seconds: _seconds,
      wait: _wait,
      hold: _hold,
      pelvis,
      pace,
      ...route
    }: ICrouchWalk = context.params;
    AutoMovieMotionHumanRefusal.Bound.within(
      "pelvis",
      pelvis,
      -Infinity,
      0,
      "hip heights",
      "maximum",
    );
    const phases: TravelClock = travelClock(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: STAND_AT_END,
      decisive: "arrive",
      phases,
      base: AutoMovieMotionHumanBase.travel(context, {
        ...route,
        pace: pace ?? "slow",
        gait: { bob: { mean: pelvis, amplitude: 0 } },
        phases,
        start: "move",
        end: "hold",
      }),
      parts: [],
    });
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
   */
  export function routeWithStop(
    context: IAutoMovieMotionHumanActionContext<IRouteWithStop>,
  ): IAutoMovieMotionHumanPrepared {
    const { stop, firstSeconds, secondSeconds, ...route }: IRouteWithStop =
      context.params;
    AutoMovieMotionHumanRefusal.Bound.above("firstSeconds", firstSeconds, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.above(
      "secondSeconds",
      secondSeconds,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "first" | "resume" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "first", length: firstSeconds, fixed: true, event: false },
        { name: "resume", length: secondSeconds, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: STAND_AT_END,
      decisive: "arrive",
      phases,
      base: AutoMovieMotionHumanBase.travel(context, {
        ...route,
        phases,
        start: "start",
        end: "end",
        pass: { target: stop, time: "resume" },
      }),
      parts: [],
    });
  }
}

/** Shared end cut after the feet have come to rest. */
const STAND_AT_END: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: { start: 1, end: 1 }, blend: 0 }],
  });

/** The departure and deadline on a fixed action clock. */
type TravelClock = IAutoMovieMotionHumanPhases<
  "start" | "wait" | "move" | "hold" | "end"
>;

/** Lay out a rest-to-rest window without retiming the gait. */
function travelClock(
  context: IAutoMovieMotionHumanActionContext,
  window: AutoMovieMotionHumanLocomotion.IWindow,
): TravelClock {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  AutoMovieMotionHumanRefusal.Bound.above("seconds", window.seconds, 0, "s");
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: window.wait ?? 0, fixed: true, event: false },
      { name: "move", length: window.seconds, fixed: true },
      { name: "hold", length: window.hold ?? 0, fixed: true },
    ],
  });
}
