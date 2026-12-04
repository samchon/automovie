import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRefusalRange,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareCheckHumanReach } from "../../compose/internal/prepareCheckHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_PERFORMANCE_PROP_FLIGHT,
} from "../../perform/internal/HUMAN_PERFORMANCE_PROP_FLIGHT";
import type { HumanPropLaunchRead } from "../../perform/internal/HumanPropLaunchRead";
import type {
  IHumanPerformancePropFlightReader,
} from "../../perform/internal/IHumanPerformancePropFlightReader";
import type {
  IHumanPropFlightOwnership,
} from "../../perform/internal/IHumanPropFlightOwnership";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { HUMAN_INTERCEPT_ZERO as ZERO } from "./HUMAN_INTERCEPT_ZERO";
import { readHumanNumericDefault as defaulted } from "./readHumanNumericDefault";

/** Prepare the first admitted or explicitly timed hand intercept. */
export function prepareHumanReachIntercept(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IAutoMovieMotionHumanIntercept.IIntercept {
  const flight: IFlight = read(context, props);
  const placed: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    props.beneath === undefined || placed.includes(props.beneath)
      ? placed
      : [...placed, props.beneath];
  const posture: ((t: number) => IAutoMovieMotionHumanPosture) | undefined =
    beneath.length === 0
      ? context.carrier?.posture
      : prepareHumanBeneath({ ...context, beneath });
  let previous: number | undefined;
  let posed: IAutoMovieMotionHumanPosture | undefined;
  function carriedAt(t: number): IAutoMovieMotionHumanPosture | undefined {
    if (previous !== t) {
      previous = t;
      posed = posture?.(t);
    }
    return posed;
  }
  // A catching arm meets the prop with the elbow kept bent at least the
  // defaults' margin, so it has room left to give.
  const bent: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "reach.margin",
  );
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [bent.use];
  const margin: IAutoMovieMotionGoal.IMargin = {
    type: "bend",
    least: bent.value,
  };
  const arms: IArm[] = (props.sides ?? SIDES).map(
    (side: AutoMovieHumanSide): IArm =>
      prepareArm(context, side, flight, margin, carriedAt),
  );
  return props.time === undefined
    ? earliest(props, flight, arms, defaults)
    : pinned(
        props.time,
        flight,
        arms,
        defaults,
        props.reachAxis === "partner" ? props.anchor : undefined,
      );
}

/*
 * The part of one launch the solve reads: its action-local span, the prop's
 * contact point on it and the prop's width across the hand.
 */
interface IFlight {
  launch: IAutoMovieMotionPropLaunch;
  start: number;
  end: number;
  width: number;
  point(t: number): IAutoMovieVector3;
}

/*
 * One hand that may meet the prop, read at a second.
 */
interface IArm {
  side: AutoMovieHumanSide;
  read(t: number): IReading;
}

/*
 * A hand's reach of the prop at a second: the room to spare (negative beyond
 * reach), the palm's travel from its entry place to the prop's near surface,
 * the aimed movement's time over it and the skill ranges that time read.
 */
interface IReading {
  slack: number;
  travel: number;
  needed: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * One hand's meeting: its second and the hand's reading there.
 */
interface ICandidate {
  arm: IArm;
  time: number;
  reading: IReading;
}

/** The owned span and the last sample needed to bracket it. */
interface IFlightWindow {
  start: number;
  end: number;
  through: number;
}

function read(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IFlight {
  const reader: IHumanPerformancePropFlightReader = context.prop(props.prop);
  if (
    reader.prop.fixed === true ||
    reader.prop.worn !== undefined ||
    reader.prop.motion !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "only a portable prop moved by its launch can be met in flight",
      fix: "intercept a thrown, kicked or struck prop",
    });
  const launchAt: IAutoMovieMotionHumanPropReader["launchAt"] = reader.launchAt;
  if (launchAt === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the prop's reader tracks no flights",
      fix: "intercept the prop inside a performance that places its launches",
    });
  function film(t: number): number {
    return context.offset + t;
  }
  const lo: number = Math.min(props.start, props.time ?? props.start);
  const hi: number = Math.max(props.end, props.time ?? props.end);
  const launch: IAutoMovieMotionPropLaunch = launched(context, props);
  const count: number = Math.ceil((hi - lo) / STEP);
  function grid(i: number): number {
    return Math.min(hi, lo + i * STEP);
  }
  function window(owner: HumanPropLaunchRead): IFlightWindow | undefined {
    function owns(t: number): boolean {
      return owner(film(t)) === launch;
    }
    // Close the first owned grid second and the first later loss by
    // bisection on the reader's custody.
    let first: number = -1;
    for (let i: number = 0; i <= count && first < 0; ++i)
      if (owns(grid(i))) first = i;
    if (first < 0) return undefined;
    let last: number = first;
    while (last < count && owns(grid(last + 1))) ++last;
    return {
      start:
        first === 0
          ? lo
          : AutoMovieEngineMath.bracketedBisection(
              owns,
              grid(first),
              grid(first - 1),
              TOLERANCE,
            ) + TOLERANCE,
      end:
        last === count
          ? hi
          : AutoMovieEngineMath.bracketedBisection(
              owns,
              grid(last),
              grid(last + 1),
              TOLERANCE,
            ) - TOLERANCE,
      through: grid(Math.min(last + 1, count)),
    };
  }
  function approachOf({
    start,
    end,
  }: IFlightWindow): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
    return reader.flightApproach?.(film(end), film(start));
  }
  const ownership: IHumanPropFlightOwnership | undefined =
    reader[HUMAN_PERFORMANCE_PROP_FLIGHT]?.();
  const prospective: IFlightWindow | undefined =
    ownership === undefined ? undefined : window(ownership.launchAt);
  let selected: IFlightWindow | undefined;
  let approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined;
  if (ownership !== undefined && prospective !== undefined) {
    const through: number = film(prospective.through);
    const admitted: HumanPropLaunchRead = ownership.admit(through);
    const confirmed: IFlightWindow | undefined = window(
      (t: number): IAutoMovieMotionPropLaunch | undefined =>
        t <= through ? admitted(t) : undefined,
    );
    if (sameWindow(confirmed, prospective)) {
      approach = approachOf(confirmed);
      // Demanding the approach can place more actions. Check that the
      // publication still owns the same window after that placement.
      const current: IHumanPropFlightOwnership | undefined =
        reader[HUMAN_PERFORMANCE_PROP_FLIGHT]?.();
      if (
        approach?.launch === launch &&
        current !== undefined &&
        sameWindow(window(current.launchAt), confirmed)
      )
        selected = confirmed;
    }
  }
  if (selected === undefined) {
    selected = window(launchAt);
    if (selected === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "from",
        value: props.start,
        reason: `the launch read never carries ${props.prop} between ${lo.toFixed(3)} and ${hi.toFixed(3)} s`,
        fix: "place the window over the prop's flight from the partner's release",
      });
    approach = approachOf(selected);
  }
  const { start, end }: IFlightWindow = selected;
  const sample: (t: number) => IAutoMovieRigidTransform =
    approach !== undefined && approach.launch === launch
      ? (t: number): IAutoMovieRigidTransform => approach.sample(film(t))
      : (t: number): IAutoMovieRigidTransform => reader.frame(film(t));
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = launch.sphere;
  return {
    launch,
    start,
    end,
    width:
      sphere !== undefined
        ? 2 * sphere.radius
        : (reader.prop.affordances?.find(
            (affordance: IAutoMovieAffordance): boolean =>
              affordance.aperture !== undefined,
          )?.aperture ?? 0),
    point: (t: number): IAutoMovieVector3 => {
      const frame: IAutoMovieRigidTransform = sample(t);
      return sphere === undefined
        ? frame.position
        : AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              sphere.centre,
            ),
          );
    },
  };
}

function sameWindow(
  a: IFlightWindow | undefined,
  b: IFlightWindow,
): a is IFlightWindow {
  return (
    a !== undefined &&
    a.start === b.start &&
    a.end === b.end &&
    a.through === b.through
  );
}

/*
 * The launch the solve reads: the throwing action's one launch of the prop.
 */
function launched(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IAutoMovieMotionPropLaunch {
  const source: IAutoMovieMotionHumanPlacedAction = context.action(
    props.anchor,
  );
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.prop === props.prop,
    );
  if (launches.length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: props.anchor,
      reason: `the throwing action publishes ${launches.length} launches of ${props.prop}, not one`,
      fix: "name, in anchor, the action that releases the prop",
    });
  return launches[0]!;
}

/*
 * A hand read through the reach owner: the palm measured to the prop's centre
 * within the margin (`AutoMovieMotionHumanReach.measure`), half the prop's
 * width added to the slack and taken off the travel, since the palm meets the
 * near surface; and the aimed movement's time over that travel at the
 * performer's skill (`AutoMovieMotionHumanVariation.accuracy`).
 */
function prepareArm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  flight: IFlight,
  margin: IAutoMovieMotionGoal.IMargin,
  posture: (t: number) => IAutoMovieMotionHumanPosture | undefined,
): IArm {
  const half: number = flight.width / 2;
  const limb: IAutoMovieMotionHumanReach.Limb =
    side === "left" ? "leftArm" : "rightArm";
  const measure = AutoMovieMotionHumanReach.prepareMeasurePoint(context, {
    limb,
    side,
    effector: { type: "hand", side, surface: "palm" },
    margin,
  });
  const shoulder = prepareCheckHumanReach(context.body, limb);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const toEntry = AutoMovieEngineRigidTransform.preparePoint({
    position: entry.root,
    rotation: humanPostureHeading(entry),
  });
  return {
    side,
    read: (t: number): IReading => {
      const point: IAutoMovieVector3 = flight.point(t);
      const carried: IAutoMovieMotionHumanPosture | undefined = posture(t);
      const measured: IAutoMovieMotionHumanReach.IMeasured = measure(
        carried === undefined
          ? point
          : toEntry(
              AutoMovieEngineRigidTransform.prepareLocalPoint({
                position: carried.root,
                rotation: humanPostureHeading(carried),
              })(point),
            ),
      );
      const slack: number =
        carried === undefined
          ? measured.slack
          : measured.reach - shoulder(carried, point).distance;
      const travel: number = Math.max(0, measured.travel - half);
      const accurate: IAutoMovieMotionHumanVariation.IAccurate =
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: travel,
          target: flight.width,
        });
      return {
        slack: slack + half,
        travel,
        needed: accurate.duration,
        uses: accurate.uses,
      };
    },
  };
}

/*
 * Whether a hand meets the prop by its reading at a second.
 */
function meets(reading: IReading, t: number): boolean {
  return reading.slack >= 0 && t >= reading.needed;
}

/*
 * A hand's first meeting between two seconds: the first grid second it meets
 * the prop at, its boundary closed by bisection.
 */
function first(hand: IArm, lo: number, hi: number): ICandidate | undefined {
  const count: number = Math.ceil((hi - lo) / STEP);
  let previous: number = lo;
  for (let i: number = 0; i <= count; ++i) {
    const time: number = Math.min(hi, lo + i * STEP);
    const reading: IReading = hand.read(time);
    if (!meets(reading, time)) {
      previous = time;
      continue;
    }
    if (i !== 0) {
      // The boundary between the last miss and this meeting; the
      // bisection returns its missing side, a tolerance short of it.
      const closer: number =
        AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => meets(hand.read(t), t),
          time,
          previous,
          TOLERANCE,
        ) + TOLERANCE;
      if (closer < time) {
        const closed: IReading = hand.read(closer);
        if (meets(closed, closer))
          return { arm: hand, time: closer, reading: closed };
      }
    }
    return { arm: hand, time, reading };
  }
  return undefined;
}

function earliest(
  props: IAutoMovieMotionHumanIntercept.ISolve,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const lo: number = Math.max(props.start, flight.start);
  const hi: number = Math.min(props.end, flight.end);
  const candidates: readonly (ICandidate | undefined)[] =
    lo <= hi
      ? arms.map((hand: IArm): ICandidate | undefined => first(hand, lo, hi))
      : [];
  const chosen: ICandidate | undefined = candidates.reduce<
    ICandidate | undefined
  >(
    (
      best: ICandidate | undefined,
      next: ICandidate | undefined,
    ): ICandidate | undefined =>
      next !== undefined &&
      (best === undefined ||
        next.time < best.time ||
        (next.time === best.time && next.reading.slack > best.reading.slack))
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "from",
      value: props.start,
      feasible: span(flight, arms),
      reason: `${props.prop}'s path never comes within reach of ${arms.map((hand: IArm): string => `the ${hand.side} hand`).join(" or ")} in time between ${props.start.toFixed(3)} and ${props.end.toFixed(3)} s`,
      fix: "widen the window to the seconds a reach could meet it, or stand on the prop's path",
    });
  return meeting(flight, chosen, defaults);
}

function pinned(
  t: number,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
  partner: string | undefined,
): IAutoMovieMotionHumanIntercept.IIntercept {
  if (t < flight.start || t > flight.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: t,
      feasible: {
        kind: "range",
        minimum: flight.start,
        maximum: flight.end,
        unit: "s",
      },
      reason: `the prop is not on this flight at ${t.toFixed(3)} s`,
      fix: "pin the meeting to a second while the prop is in flight",
    });
  const candidates: ICandidate[] = arms.map(
    (hand: IArm): ICandidate => ({
      arm: hand,
      time: t,
      reading: hand.read(t),
    }),
  );
  const able: ICandidate[] = candidates.filter(
    (candidate: ICandidate): boolean => meets(candidate.reading, t),
  );
  const chosen: ICandidate | undefined = able.reduce<ICandidate | undefined>(
    (best: ICandidate | undefined, next: ICandidate): ICandidate =>
      best === undefined || next.reading.slack > best.reading.slack
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined) {
    const nearest: ICandidate = candidates.reduce(
      (best: ICandidate, next: ICandidate): ICandidate =>
        next.reading.slack > best.reading.slack ? next : best,
    );
    const short: number = -nearest.reading.slack;
    const anchoredMiss: boolean = short > 0 && partner !== undefined;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: anchoredMiss ? "partner" : "at",
      value: anchoredMiss ? partner : t,
      feasible: span(flight, arms),
      reason: anchoredMiss
        ? `at ${t.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the arms allowed to receive it`
        : short > 0
          ? `at ${t.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the ${nearest.arm.side} hand's reach`
          : `at ${t.toFixed(3)} s a reach to the prop needs ${nearest.reading.needed.toFixed(3)} s from the entry pose`,
      fix: "pin the meeting to a second the reach can make, or stand closer to the prop's path",
    });
  }
  return meeting(flight, chosen, defaults);
}

function meeting(
  flight: IFlight,
  met: ICandidate,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const before: number = Math.max(flight.start, met.time - VELOCITY_STEP);
  const after: number = Math.min(flight.end, met.time + VELOCITY_STEP);
  return {
    time: met.time,
    point: flight.point(met.time),
    side: met.arm.side,
    velocity:
      after > before
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              flight.point(after),
              flight.point(before),
            ),
            1 / (after - before),
          )
        : ZERO,
    reach: met.reading.travel,
    width: flight.width,
    defaults,
    variations: met.reading.uses,
  };
}

/*
 * The seconds of the flight at which some hand could meet the prop, on the
 * bracketing grid; none when no second can.
 */
function span(
  flight: IFlight,
  arms: readonly IArm[],
): IAutoMovieMotionHumanRefusalRange | null {
  let opening: number | null = null;
  let closing: number | null = null;
  const count: number = Math.ceil((flight.end - flight.start) / STEP);
  for (let i: number = 0; i <= count; ++i) {
    const t: number = Math.min(flight.end, flight.start + i * STEP);
    if (arms.some((hand: IArm): boolean => meets(hand.read(t), t))) {
      if (opening === null) opening = t;
      closing = t;
    }
  }
  return opening === null
    ? null
    : { kind: "range", minimum: opening, maximum: closing, unit: "s" };
}

/*
 * Both hands, in the order a tie is broken by.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/*
 * The bracketing grid, seconds: 240 Hz, finer than a ball crossing a hand's
 * reach at court or field speeds (a 30 m/s ball travels 0.125 m per step).
 */
const STEP: number = 1 / 240;

/*
 * The width, seconds, the meeting's boundary is closed to.
 */
const TOLERANCE: number = 1e-6;

/*
 * The half-width of the central difference read for the incoming velocity,
 * seconds.
 */
const VELOCITY_STEP: number = 1e-3;
