import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPlaced } from "../../compose/internal/AutoMovieMotionHumanPlaced";
import { HumanTrunkPose } from "../../compose/internal/HumanTrunkPose";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { lookPrimitive } from "../../compose/internal/lookPrimitive";
import { motionManner } from "../../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { throwObjectLaunch } from "../../throwing/internal/throwObjectLaunch";
import { ballCourtChamber } from "./ballCourtChamber";
import { ballCourtClock } from "./ballCourtClock";
import { ballCourtHand } from "./ballCourtHand";
import { ballCourtShotFinish } from "./ballCourtShotFinish";
import { ballCourtSphere } from "./ballCourtSphere";

/*
 * Plan a planted basketball or handball phrase on the same clock as its
 * release. Basketball's return from the floor and the handball throw keep the
 * actual ball as a single performance prop. The contest waves and raises the
 * hands without an authored ball impulse. FIBA WABC Level 2 §1.1.1 identifies a
 * high-hand finish for a closeout. Wagner et al. (2011), J Sports Sci Med
 * 10:73–80, distinguishes grounded and airborne handball delivery. This first
 * grounded version uses a planted base and a separate arm cocking and delivery
 * phase. Phase durations and limb targets are provisional staging values.
 *
 * Pace and skill. The release falls on the `stroke` instant that a staged
 * catch and the aimed flight read, so skill never retimes it and never
 * scatters the release, which would turn an authored score or pass into a
 * miss: an intended miss is authored through `at`. Pace reaches the phrase
 * through `manner` and the performance's tempo, which move the release with
 * the phrase as one clock.
 * Parameter context: The ball-sport action instance and its actor and prop readers.
 * Parameter kind: The checked court phrase selected by ballSport.
 * Returns: Planted motion with named beats and, for a release, a grip window
 * and the one prop launch.
 * For an unavailable spherical prop or required aim.
 */
export function ballCourt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  kind: Kind,
): IAutoMovieMotionHumanActionPlan {
  const { body, params }: typeof context = context;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const row: (typeof PHRASES)[Kind] = PHRASES[kind];
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    params.manner,
  );
  const guard: boolean = kind === "highHandContest";
  const dribble: boolean = kind === "dribbleRelease";
  const one: boolean = dribble || kind === "handballThrow";
  const hands: readonly AutoMovieHumanSide[] = one
    ? [params.hand ?? "right"]
    : ["left", "right"];
  const phases: IAutoMovieMotionHumanPhases<ballCourtClock.Instant> =
    ballCourtClock(context, row, guard);
  const clock: IAutoMovieMotionClock = phases.clock;

  const release: number = clock.at("stroke");
  const arm: number = body.measure.upperArm + body.measure.forearm;
  function weight(t: number): number {
    return clock.envelope(["start", "ready"], ["relax", "end"], t);
  }
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: clock.at("ready"),
    relax: clock.at("relax"),
    end: clock.duration,
  };
  const target: IAutoMovieVector3 | undefined = params.at;
  const prop: string | undefined = params.prop;
  if (!guard && prop === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "prop",
      value: prop,
      reason: `${kind} releases a real prop`,
      fix: "name the ball the performer is holding",
    });
  if (!guard && !dribble && target === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: target,
      reason: `${kind} needs an aim point`,
      fix: "give a world point for the flight or its first floor contact",
    });
  const ball: ballCourtSphere.IResult | undefined =
    guard || prop === undefined
      ? undefined
      : ballCourtSphere(context, prop, hands);
  const radius: number = ball?.sphere.radius ?? 0;
  // Both palms carry the sphere ahead of the trunk, so its own surface must
  // clear the chest and the face through the chamber and the stroke.
  const chamber: ReturnType<typeof ballCourtChamber> | undefined =
    ball !== undefined &&
    (kind === "chestPass" || kind === "bouncePass" || kind === "setShot") &&
    context.entry.holds.left === prop &&
    context.entry.holds.right === prop
      ? ballCourtChamber(body, radius)
      : undefined;
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    HumanTrunkPose.crouch({
      body,
      standing: entry,
      clock,
      rise: ["start", "ready"],
      fall:
        kind === "setShot" || kind === "handballThrow"
          ? ["strokeStart", "stroke"]
          : ["relax", "end"],
      depth: row.depth * body.measure.stature * modifiers.extent,
      pitch: row.lean,
    }),
  ];
  function place(
    side: AutoMovieHumanSide,
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    resolution?: Parameters<IAutoMovieMotionHumanPlaced.IArm["place"]>[2],
  ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> {
    const u: number = clock.progress("strokeStart", "stroke", t);
    const follow: number = clock.progress("stroke", "strokeEnd", t);
    const shoulders: IAutoMovieVector3 = AutoMovieMotionHumanPlaced.shoulders(
      body,
      posture,
      resolution,
    );
    const yaw: number = posture.yaw;
    const { offset, facing }: ballCourtHand.ITarget = ballCourtHand(
      kind,
      side,
      u,
      follow,
      body.measure.shoulderHalfWidth,
      arm,
      radius,
    );
    // The palms stay either side of the sphere, so its centre shares their
    // height and forward reach on the midline.
    const reach: number =
      chamber !== undefined
        ? chamber(
            posture,
            resolution,
            AutoMovieEngineVector3.add(
              shoulders,
              turn(yaw, { x: 0, y: offset.y, z: 0 }),
            ),
            turn(yaw, { x: 0, y: 0, z: 1 }),
            offset.z,
          )
        : offset.z;
    return {
      point: AutoMovieEngineVector3.add(
        shoulders,
        turn(yaw, { ...offset, z: reach }),
      ),
      facing: AutoMovieEngineVector3.normalize(turn(yaw, facing)),
      forward: dribble ? turn(yaw, { x: 0, y: 0, z: 1 }) : { x: 0, y: 1, z: 0 },
    };
  }
  for (const side of hands)
    primitives.push(
      ...AutoMovieMotionHumanPlaced.arm({
        body,
        side,
        from: span.start,
        to: span.end,
        rest: AutoMovieMotionHumanArm.angles(context.entry.pose, side),
        weight,
        span,
        // The clock is the law's own, lengthened by a slower tempo.
        together: AutoMovieMotionHumanArm.together(
          context.handover,
          true,
          context.tempo,
        ),
        bend: guard || kind === "handballThrow" ? "raised" : "forward",
        // The palm presses or pushes the ball through its centre: its contact
        // may move round the ball within the palm's covering band, its normal
        // the ball's there (`sphere`), and the fingers' up or forward is only
        // how the hand is turned, which the arm planner may turn either way.
        // The ball leaves the palms at the stroke, its release, so the
        // follow-through after it holds no frame of the hand.
        roll: true,
        ...(ball === undefined ? {} : { sphere: { radius, until: release } }),
        place: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          resolution?: Parameters<IAutoMovieMotionHumanPlaced.IArm["place"]>[2],
        ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =>
          place(side, posture, seconds, resolution),
      }),
    );
  if (target !== undefined)
    primitives.push(
      lookPrimitive({
        body,
        recruit: "head",
        from: 0,
        to: clock.duration,
        weight,
        target: (): IAutoMovieVector3 => target,
      }),
    );
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...composeMotionHumanAction({
      base: AutoMovieMotionHumanBase.still(
        clock.duration,
        entry,
        AutoMovieMotionHumanBase.plants(),
      ),
      clock,
      primitives,
      contact: "stroke",
    }),
    events: phases.events(),
  };
  if (ball === undefined || prop === undefined) return plan;

  const seconds: number = params.flightSeconds ?? row.flight;
  const aim: IAutoMovieMotionPropLaunch["aim"] =
    target === undefined || dribble
      ? undefined
      : {
          seconds,
          point:
            kind === "bouncePass"
              ? { ...target, y: target.y + radius }
              : target,
        };
  const point: IAutoMovieVector3 = ball.reader.frame(context.start).position;

  // A dribble pushes the ball down hard enough that its rebound comes back
  // to the hand: from e^2 (v^2 + 2 g d) = 2 g d over the held centre's drop
  // d to the floor, v = sqrt(2 g d (1 / e^2 - 1)). A ball that declares no
  // restitution keeps the provisional push of 1.3 sqrt(g arm).
  const restitution: number | undefined = ball.reader.prop.body?.restitution;
  const drop: number = point.y + ball.sphere.centre.y - ball.sphere.radius;
  const push: number =
    restitution !== undefined && restitution > 0 && restitution < 1
      ? Math.sqrt(
          2 *
            AutoMovieEngineGravity.STANDARD *
            drop *
            (1 / restitution ** 2 - 1),
        )
      : 1.3 * Math.sqrt(AutoMovieEngineGravity.STANDARD * arm);
  const velocity: IAutoMovieVector3 = dribble
    ? { x: 0, y: -push, z: 0 }
    : { x: 0, y: 0, z: 0 };
  const launch: IAutoMovieMotionPropLaunch = {
    prop,
    seconds: release,
    point,
    velocity,
    sphere: ball.sphere,
    ...(aim === undefined ? {} : { aim }),
  };
  const grips: IAutoMovieMotionHumanContactWindow[] = hands.flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] =>
      throwObjectLaunch.held(prop, side, release / clock.duration),
  );
  return {
    ...plan,
    ...(kind === "setShot"
      ? { posture: ballCourtShotFinish(body, plan.posture, clock, place) }
      : {}),
    contacts: [...plan.contacts, ...grips],
    launches: [...(plan.launches ?? []), launch],
  };
}
/*
 * The court phrases handled by this planner.
 */
type Kind =
  | "dribbleRelease"
  | "chestPass"
  | "bouncePass"
  | "setShot"
  | "handballThrow"
  | "highHandContest";

/*
 * The record of `IPHRASESEntryItem`'s site.
 */
type IPHRASESEntryItem = {
  depth: number;
  lean: number;
  prepare: number;
  attack: number;
  flight: number;
};

/*
 * Planted motion parameters. Depth scales by stature; lean is forward degrees.
 * Durations are provisional seconds.
 */
const PHRASES: Readonly<Record<Kind, IPHRASESEntryItem>> = {
  dribbleRelease: {
    depth: 0.04,
    lean: 14,
    prepare: 0.36,
    attack: 0.21,
    flight: 0,
  },
  chestPass: {
    depth: 0.025,
    lean: 6,
    prepare: 0.37,
    attack: 0.24,
    flight: 0.42,
  },
  bouncePass: {
    depth: 0.04,
    lean: 11,
    prepare: 0.39,
    attack: 0.25,
    flight: 0.28,
  },
  setShot: { depth: 0.06, lean: 6, prepare: 0.45, attack: 0.35, flight: 0.88 },
  handballThrow: {
    depth: 0.035,
    lean: 12,
    prepare: 0.48,
    attack: 0.22,
    flight: 0.33,
  },
  highHandContest: {
    depth: 0.05,
    lean: 7,
    prepare: 0.34,
    attack: 0.55,
    flight: 0,
  },
};

/*
 * Rotate a direction or body-relative offset into the performer's heading.
 */
function turn(yaw: number, local: IAutoMovieVector3): IAutoMovieVector3 {
  return HumanFrame.point({ origin: { x: 0, y: 0, z: 0 }, yaw }, local);
}
