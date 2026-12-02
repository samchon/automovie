import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ballCourtClock } from "./ballCourtClock";
import { ballCourtHand, prepareBallCourtHand } from "./ballCourtHand";
import { ballCourtSphere } from "./ballCourtSphere";

/**
 * Plan a planted basketball or handball phrase on the same clock as its
 * release. Basketball's return from the floor and the handball throw keep the
 * actual ball as a single performance prop. The contest raises the hands
 * without an authored ball impulse. FIBA WABC Level 2 §1.1.1 identifies a
 * high-hand finish for a closeout. Wagner et al. (2011), J Sports Sci Med
 * 10:73–80, distinguishes grounded and airborne handball delivery. This first
 * grounded version uses a planted base and a separate arm cocking and delivery
 * phase. Phase durations and limb targets are provisional staging values.
 *
 * The phrase is data on the public commands: the body stays where it entered
 * (`AutoMovieMotionHumanBase.entered`) and sinks into the phrase's crouch
 * (`AutoMovieMotionHumanTrunk.crouch`); each hand goes through the phrase's
 * keys (`ballCourtHand`) as one planned arm (`AutoMovieMotionHumanReach.arm`):
 * the ball held at the chamber at `ready` and at the release at `stroke`, the
 * open palm at the follow-through at `strokeEnd`, back to the entry by `end`.
 * The keys stand in the body's own frame, from the shoulders' midpoint along
 * the heading, and travel with the chest the crouch moves. The ball leaves at
 * `stroke` (`AutoMovieMotionHumanCustody.launch`) and the head follows the aim
 * point (`AutoMovieMotionHumanLook.at`). The arm planner keeps the arm and the
 * ball it holds clear of the trunk, the neck and the head.
 *
 * Pace and skill. The release falls on the `stroke` instant that a staged
 * catch and the aimed flight read, so skill never retimes it and never
 * scatters the release (the launch's tolerance is 0), which would turn an
 * authored score or pass into a miss: an intended miss is authored through
 * `at`. Pace reaches the phrase through `manner` and the performance's tempo,
 * which move the release with the phrase as one clock.
 * @param context The occurrence's actor and prop readers.
 * @param kind The selected court phrase.
 * @returns Planted motion with named beats and, for a release, a grip window
 * and the one prop launch.
 * @throws {AutoMovieMotionHumanRefusal} When the spherical prop or required aim is unavailable.
 */
export function ballCourt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  kind: Kind,
): IAutoMovieMotionHumanPrepared {
  const { body, params }: typeof context = context;
  const row: (typeof PHRASES)[Kind] = PHRASES[kind];
  const guard: boolean = kind === "highHandContest";
  const dribble: boolean = kind === "dribbleRelease";
  const one: boolean = dribble || kind === "handballThrow";
  const hands: readonly AutoMovieHumanSide[] = one
    ? [params.hand ?? "right"]
    : ["left", "right"];
  const phases: IAutoMovieMotionHumanPhases<ballCourtClock.Instant> =
    ballCourtClock(context, row, guard);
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
  const arm: number = body.measure.upperArm + body.measure.forearm;

  // The body's own frame at the entry: the shoulders' midpoint, held from
  // the chest the crouch carries, and the heading turned about the vertical.
  const at0 = (frame: IAutoMovieMotionFrameTarget): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.prepareAt(context, { target: frame })(0).position;
  const chest: IAutoMovieMotionFrameTarget = { type: "link", link: "chest" };
  const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.prepareLerp(
      at0({ type: "link", link: "leftUpperArm" }),
      at0({ type: "link", link: "rightUpperArm" }),
    )(0.5),
    at0(chest),
  );
  const heading: IAutoMovieQuaternion = headingTurn(context.entry.posture.yaw);
  // A key in the body's frame (+X left, +Y up, +Z ahead, from the shoulders'
  // midpoint), carried with the chest.
  function key(
    local: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = IDENTITY,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: chest,
      axes: "world",
      transform: {
        position: AutoMovieEngineVector3.add(
          shoulders,
          AutoMovieEngineQuaternion.rotateVector(heading, local),
        ),
        rotation,
      },
    };
  }
  // The ball's centre at a key: on the midline between two palms, or one
  // radius off a lone palm along its facing.
  const reach: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof prepareBallCourtHand>>
  > = {
    left: prepareBallCourtHand(
      kind,
      "left",
      body.measure.shoulderHalfWidth,
      arm,
      radius,
    ),
    right: prepareBallCourtHand(
      kind,
      "right",
      body.measure.shoulderHalfWidth,
      arm,
      radius,
    ),
  };
  function centre(u: number, follow: number): IAutoMovieVector3 {
    const { offset, facing }: ballCourtHand.ITarget = reach[hands[0]!](
      u,
      follow,
    );
    return one
      ? AutoMovieEngineVector3.add(
          offset,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(facing),
            radius,
          ),
        )
      : { x: 0, y: offset.y, z: offset.z };
  }
  // The open palm at a key, facing the phrase's way.
  function palm(
    side: AutoMovieHumanSide,
    u: number,
    follow: number,
  ): IAutoMovieMotionHumanEffectorGoal {
    const { offset, facing }: ballCourtHand.ITarget = reach[side](u, follow);
    return {
      effector: { type: "hand", side },
      target: key(
        offset,
        AutoMovieEngineQuaternion.multiply(
          heading,
          facingUp(AutoMovieEngineVector3.normalize(facing)),
        ),
      ),
      track: "live",
    };
  }
  function held(u: number, follow: number): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "held", prop: prop! },
      // The ball is placed, held as the hands took it, and the hands turn as
      // the arms need: its own turn is no part of the phrase.
      tolerance: { rotation: { type: "angle", degrees: 180 } },
      target: key(centre(u, follow)),
      track: "live",
    };
  }
  // A hand that holds the ball carries it to the chamber and the release; a
  // free hand (a contest's, or the second hand on a ball picked up in one)
  // lays its open palm on the ball's side there.
  const stages = (
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanReach.IStage<ballCourtClock.Instant>[] =>
    ball === undefined || !holding(side)
      ? [
          { type: "goal", goal: palm(side, 0, 0), start: "ready" },
          { type: "goal", goal: palm(side, 1, 0), start: "stroke" },
          { type: "goal", goal: palm(side, 1, 1), start: "strokeEnd", end: "relax" },
        ]
      : [
          { type: "goal", goal: held(0, 0), start: "ready" },
          { type: "goal", goal: held(1, 0), start: "stroke" },
          { type: "goal", goal: palm(side, 1, 1), start: "strokeEnd", end: "relax" },
        ];

  // The hands that hold the ball as the phrase enters carry it; a hand that
  // does not takes the ball's grip site by the chamber and opens on it at the
  // release, so a ball picked up in one hand is passed with two.
  const holding = (side: AutoMovieHumanSide): boolean =>
    prop !== undefined && context.entry.holds[side] === prop;
  const carriers: readonly AutoMovieHumanSide[] = hands.filter(holding);
  const extend: boolean = kind === "setShot" || kind === "handballThrow";
  const arms: IAutoMovieMotionHumanPreparedPart[] = hands.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages: stages(side),
        back: "end",
        shape: "flat",
        recourse: [],
      }),
  );
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    // The knees give over the preparation and rise at the throw or return.
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: extend ? "stroke" : "end",
      rise: phases.time("ready"),
      fall: extend
        ? phases.time("stroke") - phases.time("strokeStart")
        : phases.end - phases.time("relax"),
      depth: row.depth * body.measure.stature,
      pitch: row.lean,
    }),
    ...arms,
  ];
  if (target !== undefined)
    parts.push(
      AutoMovieMotionHumanLook.at(context, {
        phases,
        start: "start",
        end: "end",
        target: { type: "world", transform: { position: target, rotation: IDENTITY } },
        recruit: "head",
        track: "frozen",
      }),
    );
  if (ball !== undefined && prop !== undefined)
    parts.push(
      AutoMovieMotionHumanCustody.launch(context, {
        phases,
        prop,
        sides: carriers,
        time: "stroke",
        aim: aim(context, ball, kind, row, target),
      }),
    );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "stroke",
    interrupts: BALL_SPORT_INTERRUPTS,
  });
}

/*
 * Where the released ball goes. A pass, a shot or a throw passes the aim
 * point the phrase's flight seconds after the release (a bounce pass's centre
 * one radius above its floor point), exactly: the launch's tolerance is 0. A
 * dribble's push sends the ball straight down hard enough that its rebound
 * comes back to the hand: from e² (v² + 2 g d) = 2 g d over the held centre's
 * drop d to the floor, v = √(2 g d (1 / e² − 1)); a ball that declares no
 * restitution takes the provisional push of 1.3 √(g arm).
 */
function aim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ball: ballCourtSphere.IResult,
  kind: Kind,
  row: (typeof PHRASES)[Kind],
  target: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanCustody.IAim<ballCourtClock.Instant> {
  if (kind === "dribbleRelease" || target === undefined) {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const point: IAutoMovieVector3 = ball.reader.frame(context.offset).position;
    const drop: number = point.y + ball.sphere.centre.y - ball.sphere.radius;
    const restitution: number | undefined = ball.reader.prop.body?.restitution;
    const arm: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const push: number =
      restitution !== undefined && restitution > 0 && restitution < 1
        ? Math.sqrt(2 * g * drop * (1 / restitution ** 2 - 1))
        : 1.3 * Math.sqrt(g * arm);
    return { type: "velocity", velocity: { x: 0, y: -push, z: 0 } };
  }
  return {
    type: "target",
    target: {
      type: "world",
      transform: {
        position:
          kind === "bouncePass"
            ? { ...target, y: target.y + ball.sphere.radius }
            : target,
        rotation: IDENTITY,
      },
    },
    duration: context.params.flightDuration ?? row.flight,
    tolerance: 0,
  };
}

/*
 * The turn that lays a palm's outward +Y along a unit facing.
 */
function facingUp(facing: IAutoMovieVector3): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, facing);
  const sine: number = AutoMovieEngineVector3.length(axis);
  const cosine: number = AutoMovieEngineVector3.dot(up, facing);
  if (sine < 1e-9)
    return cosine > 0
      ? IDENTITY
      : DOWNWARD;
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The court phrases handled by this planner.
 */
type Kind = ballCourtHand.Kind;

const headingTurn = AutoMovieEngineQuaternion.prepareAxisAngle({
  x: 0,
  y: 1,
  z: 0,
});

const DOWNWARD: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);

/** The cuts available after a ball-sport phrase or a released ball. */
export const BALL_SPORT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "ballSport", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "stageCatch", window: "fromStroke", blend: "smooth" },
    ],
  });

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
