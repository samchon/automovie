import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFacingToward,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { walkLongestStep } from "../../compose/locomotion/walkLongestStep";
import { walkPaced } from "../../compose/locomotion/walkPaced";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanTravelLeafHolds } from "./humanTravelLeafHolds";
import type { IWalkStationPlan } from "../../compose/locomotion/walkStation";
import type { WalkStationHorizontalRoot } from "../../compose/locomotion/walkStation";
import type { WalkStationHorizontalPoint } from "../../compose/locomotion/walkStation";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";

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
 * (`IAutoMovieMotionHumanWalkFacingToward`), backward and round the leaf as
 * it comes toward the person. Master's `HumanTravelLeafWalk` is the law this
 * ports.
 *
 * The person drives the door, so the walk is played on the handle's clock
 * (`walkPaced`): at each second the body has gone the share of its own way that
 * the stance has gone of its own, setting off as the leaf does, never stepping
 * faster than the walk's fastest cadence (`HURRY`), and closing at its own pace
 * once the leaf rests. The walk is the gait of the speed the leaf carries the
 * stance at (`gaitFor`): a slower leaf asks shorter steps, a step's length
 * growing as the 0.577th power of the speed, and a swing drawn out at most
 * 1.5 times, the rest of each step in double support, as a person walking
 * very slowly does (Wu, Simpson, van Asseldonk, van der Kooij and Ijspeert
 * 2019, Sci Rep 9:18079). Where the leaf runs slower than that gait, the body
 * waits for the stance in double support and takes each swing at its own pace
 * or faster once the stance reaches it. The cap bounds the plan's clock rate as TOTG bounds a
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
    handle: IAutoMovieMotionFrameTargetSite;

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
   * The Froude number of the walk-to-run transition, 0.5 (Kram, Domingo and
   * Ferris 1997, J Exp Biol 200:821).
   */
  export const RUN: number = 0.5;

  /*
   * The most the handle may hurry the normal walk, a multiple of its own
   * cadence: the walking gait's cadence at the walk-to-run transition (`RUN`)
   * over its normal pace's, since `walk.walking`'s cadence grows as the fourth
   * root of the Froude number; the footprints are the walk's own, so only the
   * cadence can rise. A slower gait's is its own (`gaitFor`).
   */
  export const HURRY: number = (RUN / WALK_FROUDE.normal) ** 0.25;

  /*
   * How a step's length grows with the walk's speed, a power of it, down to a
   * tenth of a metre a second: 0.577 (Wu, Simpson, van Asseldonk, van der Kooij
   * and Ijspeert 2019, "Mechanics of very slow human walking", Sci Rep
   * 9:18079, Table 1, the step length's fit `l ∝ v^β`).
   */
  export const STEP_POWER: number = 0.577;

  /*
   * The most a slow walk draws its swing out past its own pace's: single
   * support lasted 1.5 times longer at 0.1 m/s than at a person's own speed,
   * where double support lasted nearly five times longer (Wu et al. 2019).
   */
  export const STRETCH: number = 1.5;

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
    const facing: IAutoMovieMotionHumanWalkFacingToward = {
      type: "toward",
      toward: hinge,
      turn: turned(
        heading(AutoMovieEngineVector3.subtract(hinge, start)),
        entry.posture.yaw,
      ),
    };
    // The stance's way, metres from its start at each tick, and the gait for
    // the speed the leaf carries it at.
    const stance: number[] = [0];
    for (let i: number = 1; i <= rests; ++i)
      stance.push(
        stance[i - 1]! + horizontal(readings[i]!.at, readings[i - 1]!.at),
      );
    // The gait keeps up with the leaf at its fastest, read over the way
    // points' spacing; where the leaf is slower the walk waits for it.
    let fastestStance: number = 0;
    for (let i: number = 0; i < rests; ++i) {
      const to: number = Math.min(rests, i + every);
      fastestStance = Math.max(
        fastestStance,
        (stance[to]! - stance[i]!) / ((to - i) * TICK),
      );
    }
    const paced: IPaced = gaitFor(context.body, fastestStance);
    const hurry: number = paced.hurry;
    // The walk keeps the level its entry stands on (`walkLevelSupport`), a
    // raised sill included.
    const walked: IWalkStationPlan = AutoMovieMotionHumanStep.gait(
      {
        ...context,
        params: {
          to: last.at,
          ...(way.length === 0 ? {} : { via: way }),
          facing,
          armSwing: 0,
        },
      },
      { gait: paced.gait },
    );

    // The person drives the door, so the walk keeps pace with it, not behind
    // it: at each second the body has gone the share of its way the stance
    // has gone of its own.
    const resolution:
      | IAutoMoviePoseResolution.Getter
      | undefined =
      walked.horizontalRoot === undefined
        ? prepareHumanPoseResolution()
        : undefined;
    const root: WalkStationHorizontalRoot =
      walked.horizontalRoot ??
      ((seconds: number): WalkStationHorizontalPoint =>
        walked.posture(seconds, ["root"], resolution).root);
    const went: number[] = [0];
    let before: WalkStationHorizontalPoint = root(0);
    for (let i: number = 1; i * TICK <= walked.duration + 1e-9; ++i) {
      const now: WalkStationHorizontalPoint = root(i * TICK);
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
    // speed; its start and its stop are slower by its own plan, not by the
    // person's limit.
    // The walk's cruising speed is its fastest over one stride, the pelvis's
    // own sway averaged out: a short slow walk spends most of its time
    // gathering and shedding speed and turning, so a median of its speeds
    // read those, not its cruise.
    const strideTicks: number = Math.max(
      1,
      Math.round((2 * paced.period) / TICK),
    );
    let cruise: number = 0;
    for (let i: number = 0; i + strideTicks < went.length; ++i)
      cruise = Math.max(
        cruise,
        (went[i + strideTicks]! - went[i]!) / (strideTicks * TICK),
      );
    if (strideTicks >= went.length) cruise = total / walked.duration;
    const fastest: number = hurry * cruise;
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
    // Where the stance asks the body to be, walk seconds at each tick: the
    // share of its way the stance has gone, never stepping faster than the
    // fastest cadence, so where the walk's own start or stop is slower it
    // trails the stance a little and closes on it; once the leaf rests, the
    // walk's own pace.
    const ideal: number[] = [];
    for (let i: number = 0; i < stance.length; ++i)
      ideal.push(
        Math.min(
          reached((stance[i]! / span) * total),
          i === 0 ? 0 : ideal[i - 1]! + hurry * TICK,
        ),
      );
    function wanted(seconds: number): number {
      const at: number = seconds / TICK;
      if (at >= rests)
        return Math.min(
          walked.duration,
          ideal[rests]! + (seconds - rests * TICK),
        );
      const i: number = Math.floor(at);
      return ideal[i]! + (ideal[i + 1]! - ideal[i]!) * (at - i);
    }
    // The clock: the body follows the stance in double support, and takes
    // each swing once the stance reaches it at the swing's own pace or faster,
    // never slower, waiting after it for the stance; a slow walk's swing is
    // already drawn out as far as a person's is (`gaitFor`), its steps short
    // enough that the stance soon catches up.
    const swings: readonly ISwing[] = swingsOf(walked);
    const clock: number[] = [0];
    const limit: number =
      rests + 2 * Math.ceil(walked.duration / TICK) + stance.length;
    for (
      let i: number = 1, k: number = 0;
      clock[i - 1]! < walked.duration;
      ++i
    ) {
      const was: number = clock[i - 1]!;
      if (i > limit) {
        clock.push(walked.duration);
        break;
      }
      while (k < swings.length && swings[k]!.on <= was) ++k;
      const inside: boolean = k < swings.length && was >= swings[k]!.off;
      clock.push(
        Math.min(
          walked.duration,
          Math.max(
            inside ? was + TICK : was,
            Math.min(
              wanted(i * TICK),
              was + (inside ? paced.swingHurry : paced.supportHurry) * TICK,
            ),
          ),
        ),
      );
    }
    return over(walkPaced(walked, TICK, clock), props.duration);
  }

  /*
   * A walk's gait for the speed a leaf carries the stance at, and the most the
   * leaf may hurry it.
   */
  interface IPaced {
    /* The gait. */
    gait: IAutoMovieMotionHumanWalkGait;

    /*
     * The most the walk's clock may run ahead of its own, a multiple: the
     * cadence at the walk-to-run transition over the gait's own.
     */
    hurry: number;

    /*
     * The most a swing may be hurried past its own pace: to its normal share
     * of the step period at the walk-to-run transition.
     */
    swingHurry: number;

    /*
     * The most double support may be hurried past its own pace: to the rest of
     * that step period.
     */
    supportHurry: number;

    /* The gait's step period, seconds. */
    period: number;
  }

  /*
   * The gait a person walks at a leaf's speed. At or above the normal pace,
   * the normal gait, hurried at most `HURRY`. Slower, the gait of that speed:
   * its steps shortened as the 0.577th power of the speed (`STEP_POWER`, Wu et
   * al. 2019), the normal step at the normal pace; its swing keeping its share
   * of the longer step period until it is `STRETCH` times the normal pace's
   * swing, the rest of each step in double support (Wu et al. 2019: from a
   * person's own speed to 0.1 m/s double support lasted nearly five times
   * longer and single support 1.5 times); and hurried at most to the step
   * period of the walk-to-run transition (Froude 0.5), its footprints its own,
   * shedding its double support first: each phase is hurried no shorter than
   * it lasts at that transition.
   * Parameter body: The walker.
   * Parameter speed: The stance's mean speed while the leaf swings, m/s.
   * Returns: The gait and its hurry.
   */
  function gaitFor(body: IAutoMovieMotionHumanBody, speed: number): IPaced {
    const normal: IAutoMovieMotionHumanWalkGait = walkWalking(
      WALK_FROUDE.normal,
    );
    const l: number = body.measure.hipHeight;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const cruise: number = Math.sqrt(normal.froude * g * l);
    if (!(speed > 0) || speed >= cruise)
      return {
        gait: normal,
        hurry: HURRY,
        swingHurry: HURRY,
        supportHurry: HURRY,
        period: (normal.step(normal.froude) * l) / cruise,
      };
    // Each gait's step period at a Froude number, seconds: its step over its
    // speed.
    const stepOf = (fr: number): number =>
      normal.step(normal.froude) * (fr / normal.froude) ** (STEP_POWER / 2);
    const periodOf = (fr: number, step: number): number =>
      (step * l) / Math.sqrt(fr * g * l);
    const froude: number = speed ** 2 / (g * l);
    const period: number = periodOf(froude, stepOf(froude));
    const run: number = periodOf(RUN, normal.step(RUN));
    const swing: number = Math.min(
      normal.swing * period,
      STRETCH *
        normal.swing *
        periodOf(normal.froude, normal.step(normal.froude)),
    );
    return {
      gait: {
        ...normal,
        froude,
        step: (fr: number): number => Math.min(walkLongestStep(), stepOf(fr)),
        swing: swing / period,
      },
      // The step period at the walk-to-run transition, its step the normal
      // gait's there, over which the gait's own footprints may be hurried; a
      // hurried step sheds its double support first, each phase at most as
      // short as at that transition, the swing its normal share of the step.
      hurry: period / run,
      swingHurry: swing / (normal.swing * run),
      supportHurry: (period - swing) / ((1 - normal.swing) * run),
      period,
    };
  }

  /*
   * A foot's swing in the walk's own time: from leaving the floor to landing,
   * walk seconds.
   */
  interface ISwing {
    /* The second the foot leaves the floor. */
    off: number;

    /* The second it lands. */
    on: number;
  }

  /*
   * Both feet's swings in order: each foot's gaps between its contact
   * windows, overlapping swings joined.
   */
  function swingsOf(plan: IAutoMovieMotionHumanActionPlan): ISwing[] {
    const all: ISwing[] = [];
    for (const part of FEET) {
      const held: [number, number][] = plan.contacts
        .filter(
          (window: IAutoMovieMotionHumanContactWindow): boolean =>
            window.part === part,
        )
        .map((window: IAutoMovieMotionHumanContactWindow): [number, number] => [
          window.from * plan.duration,
          window.to * plan.duration,
        ])
        .sort(
          (a: [number, number], b: [number, number]): number => a[0] - b[0],
        );
      let end: number = 0;
      for (const [from, to] of held) {
        if (from > end + GAP_SECONDS) all.push({ off: end, on: from });
        end = Math.max(end, to);
      }
      if (held.length > 0 && end < plan.duration - GAP_SECONDS)
        all.push({ off: end, on: plan.duration });
    }
    all.sort((a: ISwing, b: ISwing): number => a.off - b.off);
    const joined: ISwing[] = [];
    for (const swing of all) {
      const last: ISwing | undefined = joined.at(-1);
      if (last !== undefined && swing.off < last.on)
        last.on = Math.max(last.on, swing.on);
      else joined.push({ ...swing });
    }
    return joined;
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
 * The feet whose contact windows bound a walk's swings.
 */
const FEET: readonly ["leftFoot", "rightFoot"] = ["leftFoot", "rightFoot"];

/*
 * The longest seam between two contact windows of one foot that is not a
 * swing, seconds: a numeric tolerance, a microsecond.
 */
const GAP_SECONDS: number = 1e-6;

/*
 * The pelvis alone, the bone a stance is read by.
 */
const HIPS: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  ["hips"],
);

/*
 * A paced walk laid over the act: its postures held on its last one after it
 * ends, its events and windows as shares of the act, and a window open at its
 * end kept open to the act's.
 */
function over(
  walked: IWalkStationPlan,
  duration: number,
): IAutoMovieMotionHumanActionPlan {
  // The horizontal root reads the walk's own clock, which the act does not.
  const { horizontalRoot: _, ...paced }: IWalkStationPlan = walked;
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
