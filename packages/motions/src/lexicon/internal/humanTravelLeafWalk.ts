import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { walk } from "../../compose/locomotion/walk";
import { walkPaced } from "../../compose/locomotion/walkPaced";
import type { walkStation } from "../../compose/locomotion/walkStation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanTravelLeafHolds } from "./humanTravelLeafHolds";

/*
 * The walk a person takes with a door they pull open, the hand on its handle:
 * the stance the hand took the handle from, kept in the leaf's frame and walked
 * on the handle's clock. Part of `HumanTravelLeaf.openDoor`.
 *
 * The stance is bound to the leaf at the take the way an attached body is
 * bound to its link (moveit2 5399d2990c18,
 * `moveit_core/robot_state/src/attached_body.cpp`,
 * `AttachedBody::computeTransform`: the link's live transform times the pose
 * stored at attachment): at each second the pelvis's floor point is the
 * handle's live point less the take's handle-to-stance offset turned by the
 * leaf's turn about the vertical since the take, and the heading is the
 * entry's turned by the same angle. A leaf turns about its hinge, so the
 * stance turns about the hinge too: the walk goes along those stances facing
 * the hinge at the angle it faced it at the take
 * (`IAutoMovieMotionHumanWalkFacing.IToward`), backward and round the leaf as
 * it comes toward the person. Master's `HumanTravelLeafWalk` is the law this
 * ports.
 *
 * The person drives the door, so the walk is played on the handle's clock
 * (`walkPaced`): at each second the body has gone the share of its own way that
 * the stance has gone of its own, setting off as the leaf does, never stepping
 * faster than the walk's fastest cadence (`HURRY`), and closing at its own pace
 * once the leaf rests. The cap bounds the plan's clock rate as TOTG bounds a
 * path's velocity by its velocity-limit curve (moveit2,
 * `moveit_core/trajectory_processing/src/time_optimal_trajectory_generation.cpp`,
 * `getVelocityMaxPathVelocity`). Humanoid loco-manipulation plans the feet the
 * same way, so the hand's target stays inside the arm's reachable region along
 * the object's path (Murooka et al. 2025, arXiv:2508.11275).
 */
export namespace humanTravelLeafWalk {
  /*
   * What the walk reads: the act's length, the instant the hand has closed on
   * the handle, and the handle's site.
   */
  export interface IProps {
    /* The act's length, seconds. */
    duration: number;

    /* The second the hand has closed on the handle, from the act's start. */
    take: number;

    /* The handle's site on the door. */
    handle: IAutoMovieMotionFrameTarget.ISite;

    /* The gripping hand. */
    side: AutoMovieHumanSide;

    /* The standing base, kept while the arm holds the handle from it. */
    standing: IAutoMovieMotionHumanActionPlan;
  }

  /*
   * Seconds between two readings of the handle's path, and between two
   * entries of the walk's clock.
   */
  export const TICK: number = 1 / 24;

  /*
   * Seconds of the handle's path between two of the walk's way points.
   */
  export const SPACING: number = 0.2;

  /*
   * The least horizontal move between two way points, metres: closer readings
   * add no way point.
   */
  export const GAP: number = 0.02;

  /*
   * The least turn of the leaf the walk follows, degrees: a leaf turned less
   * leaves the stance where it is.
   */
  export const TURN: number = 1;

  /*
   * The most the handle may hurry the walk, a multiple of its own cadence: the
   * walking gait's cadence at the walk-to-run transition, Froude 0.5 (Kram,
   * Domingo and Ferris 1997, J Exp Biol 200:821), over its normal pace's, since
   * `walk.walking`'s cadence grows as the fourth root of the Froude number; the
   * footprints are the walk's own, so only the cadence can rise.
   */
  export const HURRY: number = (0.5 / walk.FROUDE.normal) ** 0.25;

  /*
   * The walk that keeps the take's stance in the leaf's frame, on the act's
   * clock; none when the leaf does not turn after the take, or when the arm
   * holds the handle from the standing base throughout its swing
   * (`humanTravelLeafHolds`).
   * Parameter context: The door law's context; its entry is where the walk
   * starts.
   * Parameter props: The act's length, the take and the handle.
   * Returns: The base plan over the act, or null when the body may stand.
   * Refuses with `reach` on `handle` when the leaf swings faster than the
   * walk's fastest cadence follows, naming the largest swing followed; and as
   * the walk refuses its way (an obstacle in it).
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext,
    props: IProps,
  ): IAutoMovieMotionHumanActionPlan | null {
    const take: number = Math.min(props.take, props.duration);
    const site = (seconds: number): IAutoMovieRigidTransform =>
      AutoMovieMotionHumanFrame.at(context, {
        target: props.handle,
        seconds,
      });
    const taken: IAutoMovieRigidTransform = site(take);
    const unturned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      taken.rotation,
    );
    const yaw: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const floor: number = HumanSupportFrame.floor(context.body, context.entry);
    const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
    // The stance's datum is the pelvis's floor point as the entry displays
    // it, the point the walk arrives with on its `to`; the feet close round
    // it as the walk's own closing steps place them.
    const pelvis: IAutoMovieVector3 = poseBones(
      context.body,
      entry.pose,
      undefined,
      HIPS,
    ).get("hips")!.worldPosition;
    const start: IAutoMovieVector3 = { x: pelvis.x, y: floor, z: pelvis.z };
    // The stance's offset from the handle at the take, in the world.
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      start,
      taken.position,
    );

    // The stance the take relation asks at a second: the leaf's turn about
    // the vertical since the take, and the pelvis's floor point carried with it.
    function asked(seconds: number): IStance {
      const now: IAutoMovieRigidTransform = site(Math.max(take, seconds));
      const turn: number = twist(
        AutoMovieEngineQuaternion.multiply(now.rotation, unturned),
      );
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        now.position,
        AutoMovieEngineQuaternion.rotateVector(yaw(turn), offset),
      );
      return { at: { x: at.x, y: floor, z: at.z }, turn };
    }

    // Where the swing ends: the last reading at which the stance moves.
    const readings: IStance[] = [];
    for (let i: number = 0; i * TICK <= props.duration + 1e-9; ++i)
      readings.push(asked(i * TICK));
    let rests: number = 0;
    for (let i: number = 1; i < readings.length; ++i)
      if (horizontal(readings[i]!.at, readings[i - 1]!.at) > 1e-4) rests = i;
    const last: IStance = readings[rests]!;
    if (rests * TICK <= take || Math.abs(last.turn) < TURN) return null;
    // Standing while the arm holds the handle from there throughout.
    if (
      humanTravelLeafHolds.lost(context, {
        side: props.side,
        handle: props.handle,
        take,
        rests: rests * TICK,
        tick: TICK,
        standing: props.standing,
      }) === undefined
    )
      return null;

    // The way, its points a spacing apart along the handle's path.
    const way: IAutoMovieVector3[] = [];
    const every: number = Math.max(1, Math.round(SPACING / TICK));
    for (let i: number = every; i < rests; i += every) {
      const point: IAutoMovieVector3 = readings[i]!.at;
      if (horizontal(point, way.at(-1) ?? start) > GAP) way.push(point);
    }

    // The hinge: the centre the stance turns about, from the first stance
    // and the last, and the angle the body faced it at.
    const hinge: IAutoMovieVector3 = centre(start, last.at, last.turn);
    const facing: IAutoMovieMotionHumanWalkFacing.IToward = {
      type: "toward",
      toward: hinge,
      turn: turned(
        heading(AutoMovieEngineVector3.subtract(hinge, start)),
        entry.posture.yaw,
      ),
    };
    const walked: walkStation.IPlan = levelled(context, {
      to: last.at,
      ...(way.length === 0 ? {} : { via: way }),
      facing,
      armSwing: 0,
    });

    // The person drives the door, so the walk keeps pace with it, not behind
    // it: at each second the body has gone the share of its way the stance
    // has gone of its own.
    const stance: number[] = [0];
    for (let i: number = 1; i <= rests; ++i)
      stance.push(
        stance[i - 1]! + horizontal(readings[i]!.at, readings[i - 1]!.at),
      );
    const resolution:
      | ReturnType<typeof prepareHumanPoseResolution>
      | undefined =
      walked.horizontalRoot === undefined
        ? prepareHumanPoseResolution()
        : undefined;
    const root: walkStation.HorizontalRoot =
      walked.horizontalRoot ??
      ((seconds: number): walkStation.HorizontalPoint =>
        walked.posture(seconds, ["root"], resolution).root);
    const went: number[] = [0];
    let before: walkStation.HorizontalPoint = root(0);
    for (let i: number = 1; i * TICK <= walked.duration + 1e-9; ++i) {
      const now: walkStation.HorizontalPoint = root(i * TICK);
      went.push(went[i - 1]! + Math.hypot(now.x - before.x, now.z - before.z));
      before = now;
    }
    const total: number = went.at(-1)!;
    const span: number = Math.max(1e-9, stance.at(-1)!);
    function reached(length: number): number {
      let low: number = 0;
      let high: number = went.length - 1;
      while (low < high) {
        const middle: number = (low + high) >> 1;
        if (went[middle + 1]! < length) low = middle + 1;
        else high = middle;
      }
      const step: number =
        (low + 1 < went.length ? went[low + 1]! : went[low]!) - went[low]!;
      return Math.min(
        walked.duration,
        (low + (step > 1e-12 ? (length - went[low]!) / step : 0)) * TICK,
      );
    }
    // A leaf that asks the stance to go faster than the walk's fastest
    // cadence carries it leaves the walk behind, and the stance the hand
    // holds the handle from is lost. The walk's own speed is its cruising
    // speed, the median of its root's, as `walkStation` reads it; its start
    // and its stop are slower by its own plan, not by the person's limit.
    const rates: number[] = went
      .slice(1)
      .map((length: number, i: number): number => (length - went[i]!) / TICK)
      .sort((a: number, b: number): number => a - b);
    const fastest: number = HURRY * (rates[rates.length >> 1] ?? 0);
    for (let i: number = 1; i < stance.length; ++i) {
      const asked: number =
        ((stance[i]! - stance[i - 1]!) / TICK) * (total / span);
      if (asked > fastest) {
        const followed: number = Math.abs(readings[i - 1]!.turn);
        const lost: number = Math.abs(readings[i]!.turn);
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "handle",
          value: lost,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: followed,
            unit: "degrees",
          },
          reason: `the hand loses the handle at ${(i * TICK).toFixed(3)} s, the door swung ${lost.toFixed(1)} degrees, faster than the person can walk round with it at the walk's fastest cadence; the largest swing followed is ${followed.toFixed(1)} degrees`,
          fix: `open the door at most ${followed.toFixed(1)} degrees, or swing it more slowly`,
        });
      }
    }
    // The clock: the share of its way the stance has gone, never stepping
    // faster than the fastest cadence, so where the walk's own start or stop
    // is slower it trails the stance a little and closes on it.
    const clock: number[] = [];
    for (let i: number = 0; i < stance.length; ++i)
      clock.push(
        Math.min(
          reached((stance[i]! / span) * total),
          i === 0 ? 0 : clock[i - 1]! + HURRY * TICK,
        ),
      );
    // Once the leaf rests the walk closes at its own pace.
    for (let at: number = clock.at(-1)!; at < walked.duration; )
      clock.push((at = Math.min(walked.duration, at + TICK)));
    return over(walkPaced(walked, TICK, clock), props.duration);
  }

  /*
   * A stance the take relation asks: the pelvis's floor point and the
   * leaf's turn about the vertical since the take, degrees.
   */
  interface IStance {
    at: IAutoMovieVector3;
    turn: number;
  }
}

/*
 * The world's up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The pelvis alone, the bone a stance is read by.
 */
const HIPS: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  ["hips"],
);

/*
 * The walk planned on the level the entry's feet stand on. The floor gait
 * plans on the ground at height zero, so a person standing on a raised floor
 * the performance does not model (a sill above the street, a stage) is
 * lowered by that floor's height, walked there, and raised back, postures and
 * ground contacts alike, as `walkLevelSupport` does for a fixed level prop: the
 * entry's loaded soles give the height (`HumanSupportFrame.floor`), less the
 * height a flat foot's sole sockets stand above its floor.
 */
function levelled(
  context: IAutoMovieMotionHumanActionContext,
  params: IAutoMovieMotionHumanWalkParams,
): walkStation.IPlan {
  const gait: IAutoMovieMotionHumanWalkGait = walk.walking(walk.FROUDE.normal);
  const entry: IAutoMovieMotionHumanEntryState = context.entry;
  const flat: number = Math.min(
    ...HumanFoot.SOCKETS.map(
      (socket: IAutoMovieMotionHumanFoot.Socket): number =>
        HumanFoot.point(context.body, "left", socket, {
          ankle: { x: 0, y: context.body.measure.ankleHeight, z: 0 },
          rotation: HumanFoot.rotation(0, 0),
        }).y,
    ),
  );
  const height: number = HumanSupportFrame.floor(context.body, entry) - flat;
  if (Math.abs(height) < 0.01)
    return AutoMovieMotionHumanStep.gait({ ...context, params }, { gait });
  function shift(dy: number): IAutoMovieMotionHumanSupportCarry.ICarry {
    return {
      point: (p: IAutoMovieVector3): IAutoMovieVector3 => ({
        ...p,
        y: p.y + dy,
      }),
      turn: AutoMovieEngineQuaternion.identity(),
      yaw: 0,
    };
  }
  const lower: IAutoMovieMotionHumanSupportCarry.ICarry = shift(-height);
  const raise: IAutoMovieMotionHumanSupportCarry.ICarry = shift(height);
  const local: walkStation.IPlan = AutoMovieMotionHumanStep.gait(
    {
      ...context,
      params: {
        ...params,
        to: lower.point(params.to),
        ...(params.via === undefined
          ? {}
          : { via: params.via.map(lower.point) }),
      },
      entry: {
        ...entry,
        posture: HumanSupportCarry.posture(lower, entry.posture),
        pose:
          entry.pose.root === undefined || entry.pose.root === null
            ? entry.pose
            : {
                ...entry.pose,
                root: {
                  ...entry.pose.root,
                  translation: lower.point(entry.pose.root.translation),
                },
              },
        feet: {
          left: {
            ...entry.feet.left,
            ankle: lower.point(entry.feet.left.ankle),
          },
          right: {
            ...entry.feet.right,
            ankle: lower.point(entry.feet.right.ankle),
          },
        },
        supports: entry.supports.map(
          (
            contact: IAutoMovieMotionHumanEntryState.ISupport,
          ): IAutoMovieMotionHumanEntryState.ISupport =>
            contact.support.kind === "ground" &&
            contact.support.height !== undefined
              ? {
                  ...contact,
                  support: {
                    kind: "ground",
                    height: contact.support.height - height,
                  },
                }
              : contact,
        ),
      },
    },
    { gait },
  );
  return {
    ...local,
    contacts: local.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow =>
        window.support.kind === "ground"
          ? {
              ...window,
              support: {
                kind: "ground",
                height: height + (window.support.height ?? 0),
              },
            }
          : window,
    ),
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture =>
      HumanSupportCarry.posture(raise, local.posture(...args)),
  };
}

/*
 * A paced walk laid over the act: its postures held on its last one after it
 * ends, its events and windows as shares of the act, and a window open at its
 * end kept open to the act's.
 */
function over(
  walked: walkStation.IPlan,
  duration: number,
): IAutoMovieMotionHumanActionPlan {
  // The horizontal root reads the walk's own clock, which the act does not.
  const { horizontalRoot: _, ...paced }: walkStation.IPlan = walked;
  const scale: number = paced.duration / duration;
  const share = (was: number): number => Math.min(1, was * scale);
  return {
    ...paced,
    duration,
    base: paced.base ?? { kind: "standing" },
    events: paced.events
      .filter(
        (event: IAutoMovieMotionHumanActionPlan["events"][number]): boolean =>
          event.share * scale <= 1 + 1e-9,
      )
      .map(
        (
          event: IAutoMovieMotionHumanActionPlan["events"][number],
        ): IAutoMovieMotionHumanActionPlan["events"][number] => ({
          ...event,
          share: share(event.share),
        }),
      ),
    contacts: paced.contacts
      .filter(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.from * scale < 1,
      )
      .map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: share(window.from),
          to: window.to >= 1 ? 1 : share(window.to),
        }),
      ),
    posture: (
      at: number,
      channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
      projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    ): IAutoMovieMotionHumanPosture =>
      paced.posture(
        Math.min(at, paced.duration),
        channels,
        resolution,
        projection,
      ),
  };
}

/*
 * A rotation's turn about the world's vertical, degrees in (-180, 180]: the
 * twist of its swing-twist decomposition about +Y.
 */
function twist(rotation: IAutoMovieQuaternion): number {
  return turned(0, (2 * Math.atan2(rotation.y, rotation.w) * 180) / Math.PI);
}

/*
 * The heading of a horizontal direction, degrees about +Y, 0 toward +Z.
 */
function heading(v: IAutoMovieVector3): number {
  return (Math.atan2(v.x, v.z) * 180) / Math.PI;
}

/*
 * The signed turn from one heading to another, degrees in [-180, 180).
 */
function turned(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/*
 * The horizontal distance between two points, metres.
 */
function horizontal(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/*
 * The centre a point turns about to go from `from` to `to` by `degrees` about
 * +Y: `to = C + R (from - C)`, so `(I - R) C = to - R from`, with `I - R` =
 * `[[1 - c, -s], [s, 1 - c]]` on (x, z) for a turn about +Y.
 */
function centre(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  degrees: number,
): IAutoMovieVector3 {
  const r: number = (degrees * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  const rotated: IAutoMovieVector3 = {
    x: c * from.x + s * from.z,
    y: from.y,
    z: -s * from.x + c * from.z,
  };
  const bx: number = to.x - rotated.x;
  const bz: number = to.z - rotated.z;
  const det: number = (1 - c) ** 2 + s ** 2;
  return {
    x: ((1 - c) * bx + s * bz) / det,
    y: from.y,
    z: (-s * bx + (1 - c) * bz) / det,
  };
}
