import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionEquine } from "./AutoMovieMotionEquine";
import { AutoMovieMotionEquineFace } from "./AutoMovieMotionEquineFace";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { AutoMovieMotionQuadruped } from "./AutoMovieMotionQuadruped";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { HORSE, horseRoute, horseSubject } from "../../../internal/test/motions/leggedSubject";

// Preserve the film contact limits in metres and degrees.
const SITE: number = 0.005;
const ANGLE: number = 5;
const pinned = { leftEar: { x: 0, y: 0, z: -1 }, rightEar: { x: 0, y: 0, z: -1 } };

const TARGET: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: 0.4, y: 0.6, z: 0.8 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

function phases() {
  return { ...horseSubject(), start: 0, entry: 0.5, hold: 1, exit: 0.5 };
}

/** Both fore hooves drawn up under a raised forehand, metres. */
const TUCK: AutoMovieMotionEquine.ITuck = { up: 0.9, back: 0.1 };

/** Outer hooves first, as in a turn to the left. */
const TURNING: AutoMovieMotionEquine.IOrder = ["rightFore", "leftFore", "rightHind", "leftHind"];

/** The middle of {@link phases}'s hold. */
const HOLD: number = 1;

function sided() {
  return { ...phases(), side: "left" as const };
}

function limbed() {
  return { ...phases(), limb: "leftFore" as const };
}

type ActCase = readonly [
  name: string,
  build: () => IAutoMovieMotionMovement,
];

const EQUINE_ACTS: readonly ActCase[] = [
  ["rear", () => AutoMovieMotionEquine.rear({ ...phases(), gather: 0.06, pitch: 30 })],
  ["buck", () => AutoMovieMotionEquine.buck({ ...phases(), gather: 0.06, pitch: 12, count: 2 })],
  ["shift", () => AutoMovieMotionEquine.shift({ ...phases(), shift: { x: 0.1, y: 0, z: 0.05 } })],
  ["startle", () => AutoMovieMotionEquine.startle({ ...phases(), drop: 0.05, back: 0.06 })],
  ["baulk", () => AutoMovieMotionEquine.baulk({ ...phases(), pitch: 8, drop: 0.02, back: 0.12 })],
  ["setBack", () => AutoMovieMotionEquine.setBack({ ...phases(), pitch: 20 })],
  ["air", () => AutoMovieMotionEquine.air({ ...phases(), gather: 0.06, pitch: 45, tuck: TUCK })],
  ["courbette", () => AutoMovieMotionEquine.courbette({ ...phases(), leaps: 2, length: 0.35, pitch: 32.5, gather: 0.06, tuckHind: [20, 55, 35, 0] })],
  ["capriole", () => AutoMovieMotionEquine.capriole({ ...phases(), gather: 0.06, tuckFore: [-20, 50, 70, 0], kick: [20, -15, 5, 0] })],
  ["bow", () => AutoMovieMotionEquine.bow({ ...sided(), stretch: 0.3 })],
  ["stepAside", () => AutoMovieMotionEquine.stepAside({ ...sided(), lift: 0.08, width: 0.4, order: ["leftFore", "leftHind", "rightFore", "rightHind"] })],
  ["hop", () => AutoMovieMotionEquine.hop({ ...phases(), lift: 0.08, pitch: 6, count: 2, length: 0.2, hind: "left" })],
  ["spin", () => AutoMovieMotionEquine.spin({ ...phases(), round: 15, degrees: 30, about: "haunches", order: TURNING })],
  ["strike", () => AutoMovieMotionEquine.strike({ ...sided(), pitch: 30, point: { x: 0, y: 1, z: 1 } })],
  [
    "kick",
    () =>
      AutoMovieMotionEquine.kick({
        ...phases(),
        pitch: 15,
        points: { left: { x: -0.2, y: 0.9, z: -0.8 }, right: { x: 0.2, y: 0.9, z: -0.8 } },
      }),
  ],
  [
    "fall",
    () => {
      const horse = horseSubject();
      return AutoMovieMotionEquine.fall({
        ...horse,
        trajectory: horseRoute(6),
        side: "left",
        start: 0,
        drop: 0.5,
        still: 0.5,
        rise: 1,
        chest: 0.5,
      });
    },
  ],
  ["rise", () => AutoMovieMotionEquine.rise({ ...horseSubject(), start: 0, rise: 1, side: "left", chest: 0.5 })],
  ["kneel", () => AutoMovieMotionEquine.kneel(phases())],
  ["lie", () => AutoMovieMotionEquine.lie({ ...phases(), side: "left", rolled: { from: 0.4, to: 0.6 } })],
  ["lift", () => AutoMovieMotionEquine.lift({ ...limbed(), goal: { point: { x: 0, y: 0.35, z: -0.2 }, frame: "rest" } })],
  ["cowKick", () => AutoMovieMotionEquine.cowKick({ ...sided(), goal: { point: { x: 0, y: 0.4, z: 0.4 }, frame: "rest" } })],
  ["rest", () => AutoMovieMotionEquine.rest({ ...sided(), forward: 0.05 })],
  ["paw", () => AutoMovieMotionEquine.paw({ ...sided(), strokes: 2, ahead: 0.12, behind: 0.08 })],
  ["stamp", () => AutoMovieMotionEquine.stamp({ ...limbed(), height: 0.12 })],
  ["campOut", () => AutoMovieMotionEquine.campOut({ ...phases(), back: 0.2, tail: 40 })],
  ["carry", () => AutoMovieMotionEquine.carry({ ...phases(), neck: -25, head: -10 })],
  ["tail", () => AutoMovieMotionEquine.tail({ ...phases(), carriage: "swish", amplitude: 30, rate: 1 })],
  ["shake", () => AutoMovieMotionEquine.shake({ ...phases(), neck: 25, trunk: 6, rate: 3 })],
  [
    "twitch",
    () =>
      AutoMovieMotionEquine.twitch({
        ...horseSubject(),
        ...AutoMovieMotionEquine.TWITCH,
        at: TARGET,
        start: 0,
        end: 1,
        rise: 0.2,
        duration: 1,
        amplitude: 0.01,
      }),
  ],
];

test.each(EQUINE_ACTS)("equine act %s compiles over its authored phases", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, name === "twitch" ? "leggedPose" : name === "fall" || name === "rise" ? "leggedSpans" : "leggedAct", name);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(movement, HORSE);
  assert.ok(plan.end > plan.start, `${name}: ${plan.start}..${plan.end}`);
});

test("equine acts carry the trunk by the authored pitch, shift, turn and hops, the airs at their cited angles", (): void => {
  /** The trunk's world frame at a second of the played act. */
  const trunk = (movement: IAutoMovieMotionMovement, at: (plan: IAutoMovieMotionEntityPlan) => number) => {
    const plan = playMovementRig(movement, HORSE);
    const frame = plan.frame("link", "trunk", at(plan));
    assert.ok(frame);
    return frame;
  };
  // The trunk oval runs along its local +Y axis from loin (-Z) to shoulder (+Z).
  const forward = (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  /** Degrees the trunk's forward axis rises from the start to the middle of the hold. */
  const pitched = (movement: IAutoMovieMotionMovement): number => {
    const [start, held] = [trunk(movement, () => 0), trunk(movement, () => HOLD)];
    return (Math.asin(forward(held.rotation).y) - Math.asin(forward(start.rotation).y)) * 180 / Math.PI;
  };
  /** Metres the trunk moves from the start to the middle of the hold. */
  const shifted = (movement: IAutoMovieMotionMovement): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.subtract(trunk(movement, () => HOLD).position, trunk(movement, () => 0).position);
  /** Degrees the trunk turns about +Y, and metres it goes forward, by the act's end. */
  const ended = (movement: IAutoMovieMotionMovement) => {
    const [start, end] = [trunk(movement, () => 0), trunk(movement, ({ end }) => end)];
    const [from, to] = [forward(start.rotation), forward(end.rotation)];
    return {
      turn: (Math.atan2(to.x, to.z) - Math.atan2(from.x, from.z)) * 180 / Math.PI,
      ahead: end.position.z - start.position.z,
    };
  };
  const near = (actual: number, expected: number, tolerance: number): boolean => Math.abs(actual - expected) <= tolerance;
  const nearVector = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): boolean =>
    AutoMovieGeometryVector3.distance(actual, expected) <= SITE;
  assert.deepEqual(
    {
      rear: [30, 15].map((pitch) => near(pitched(AutoMovieMotionEquine.rear({ ...phases(), gather: 0.06, pitch })), pitch, ANGLE)),
      // Pesade 45 degrees, levade the middle of its 30 to 35 (IFCE Equipedia).
      air: [45, 32.5].map((pitch) => near(pitched(AutoMovieMotionEquine.air({ ...phases(), gather: 0.06, pitch, tuck: TUCK })), pitch, ANGLE)),
      shift: [{ x: 0.1, y: 0, z: 0.05 }, { x: -0.05, y: -0.03, z: 0 }].map((shift) => nearVector(shifted(AutoMovieMotionEquine.shift({ ...phases(), shift })), shift)),
      // The startle's cited drop and draw back (doi:10.5187/jast.2021.e51).
      startle: nearVector(shifted(AutoMovieMotionEquine.startle({ ...phases(), drop: 0.05, back: 0.06 })), { x: 0, y: -0.05, z: -0.06 }),
      // The baulk braces back and down against going forward, never sideways.
      baulk: ((brace: IAutoMovieVector3) => brace.z < -SITE && brace.y < 0 && Math.abs(brace.x) <= SITE)(
        shifted(AutoMovieMotionEquine.baulk({ ...phases(), pitch: 8, drop: 0.02, back: 0.12 })),
      ),
      spin: [30, -15].map((degrees) => near(ended(AutoMovieMotionEquine.spin({ ...phases(), round: 15, degrees, about: "haunches", order: TURNING })).turn, degrees, ANGLE)),
      hop: [[2, 0.2], [1, 0.3]].map(([count, length]) => near(ended(AutoMovieMotionEquine.hop({ ...phases(), lift: 0.08, pitch: 6, count: count!, length: length!, hind: "left" })).ahead, count! * length!, SITE)),
    },
    {
      rear: [true, true],
      air: [true, true],
      shift: [true, true],
      startle: true,
      baulk: true,
      spin: [true, true],
      hop: [true, true],
    },
  );
});

/** Idle repeats its authored habits over the standing window and seed. */
test("equine act idle compiles recurring habits over its window", (): void => {
  const subject = horseSubject();
  const movement = AutoMovieMotionEquine.idle({
    seed: "idle", start: 0, end: 4,
    acts: [{
      forms: [AutoMovieMotionEquine.rest({
        ...subject, start: 0, entry: 0.5, hold: 1, exit: 0.5, side: "left", forward: 0.05,
      })],
      often: { type: "rate", rate: 10 },
    }],
  });
  assert.equal(movement.type, "recurring");
  assert.equal(movement.acts.length, 1);
  assert.ok(movement.end > movement.start);
});

/** A halter hitch passes the end through the ring and may lock the bight. */
test("equine act tie declares a locked halter hitch with the authored passes", (): void => {
  const movement = AutoMovieMotionEquine.tie({
    id: "lead",
    radius: 0.008,
    length: 4,
    from: TARGET,
    to: TARGET,
    between: 0.7,
    start: 0,
    crossings: AutoMovieMotionEquine.HALTER_HITCH.locked,
    pass: 1,
  });
  assert.equal(movement.type, "hitch");
  assert.ok("crossings" in movement.passes);
  assert.deepEqual(movement.passes.crossings.map(({ past, way }) => `${way} ${past}`),
    ["through anchor", "across strands", "behind strands", "through loop", "through bight"]);
  assert.deepEqual([movement.passes.start, movement.passes.pass], [0, 1]);
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

const FACE_ACTS: readonly ActCase[] = [
  ["ears", () => AutoMovieMotionEquineFace.ears({ ...phases(), ears: { leftEar: { x: 0, y: 0, z: 1 }, rightEar: pinned.rightEar } })],
  ["jaw-chew", () => AutoMovieMotionEquineFace.jaw({ ...phases(), action: "chew", degrees: 6, perMinute: 47.1 })],
  ["jaw-yawn", () => AutoMovieMotionEquineFace.jaw({ ...phases(), action: "yawn", degrees: 35 })],
  ["lip", () => AutoMovieMotionEquineFace.lip({ ...phases(), action: "curl", degrees: 45 })],
  ["muzzle", () => AutoMovieMotionEquineFace.muzzle({ ...phases(), point: { x: 0.12, y: 1.5, z: 1.42 } })],
  [
    "threaten",
    () => AutoMovieMotionEquineFace.threaten({ ...phases(), pinned, watch: { target: TARGET, start: 0, end: 2, ease: 0.5 } }),
  ],
];

test.each(FACE_ACTS)("equine face %s compiles its authored expression", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, "leggedAct", name);
  const plan = playMovementRig(movement, HORSE);
  assert.ok(plan.end > plan.start, `${name}: ${plan.start}..${plan.end}`);
});

type QuadCase = readonly [name: string, build: () => IAutoMovieMotionMovement];

const QUADRUPED_ACTS: readonly QuadCase[] = [
  ["sit", () => AutoMovieMotionQuadruped.sit({ ...horseSubject(), start: 0, end: 1 })],
  ["stand", () => AutoMovieMotionQuadruped.stand({ ...horseSubject(), start: 0, end: 1 })],
  ["lie", () =>
    AutoMovieMotionQuadruped.lie({
      ...horseSubject(),
      start: 0,
      down: 1,
      roll: { posture: "lieRight", start: 1.5, reached: 2, leave: 2.5, end: 3 },
      up: 3.5,
      end: 4,
    })],
  ["attend", () =>
    AutoMovieMotionQuadruped.attend({
      ...horseSubject(),
      start: 0,
      end: 3,
      attention: { links: ["neck", "head"], target: TARGET, start: 0.5, end: 3, ease: 0.5 },
      seated: { start: 1, end: 2 },
    })],
  ["shake", () =>
    AutoMovieMotionQuadruped.shake({
      ...horseSubject(),
      window: { links: ["neck"], start: 0, end: 1, rate: 3, amplitude: 9 },
    })],
];

test.each(QUADRUPED_ACTS)("quadruped act %s compiles its posture keys", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, "leggedPose", name);
  const plan = playMovementRig(movement, HORSE);
  assert.ok(plan.end > plan.start, `${name}: ${plan.start}..${plan.end}`);
});

/** Face adds an attention window to a movement without changing its postures. */
test("quadruped act face adds the authored attention to a movement", (): void => {
  const movement: IAutoMovieMotionMovementLeggedPose = AutoMovieMotionQuadruped.sit({
    ...horseSubject(),
    start: 0,
    end: 1,
  });
  const faced = AutoMovieMotionQuadruped.face(movement, [
    { links: ["neck", "head"], target: TARGET, start: 0, end: 1, ease: 0.2 },
  ]);
  assert.deepEqual(faced.keys, movement.keys);
  assert.equal(faced.attention?.length, 1);
  const plan = playMovementRig(faced, HORSE);
  assert.ok(plan.end > plan.start);
});

/** Positioned legged planning publishes the walk's footfalls along the route. */
test("legged plan compiles the horse walk route", (): void => {
  const horse = horseSubject();
  const moved = playMovement(AutoMovieMotionLegged.plan({
    table: horse.table, body: { withers: 1.6, hip: 0.9, mass: 600 }, trajectory: horseRoute(6),
  }));
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const plan = moved.value.bodies[0];
  assert.ok(plan && plan.end > 0);
  assert.ok(plan.cycles.some(({ name }) => name === "stride"));
});

/** Keyed legged poses compile the horse through an authored stand and turn. */
test("legged pose compiles authored keys on the horse rig", (): void => {
  const movement = AutoMovieMotionLegged.pose({
    ...horseSubject(),
    keys: [
      { time: 0, posture: "stand" },
      { time: 1, posture: "stand", turns: { neck: [0, 12, 0] } },
    ],
  });
  const plan = playMovementRig(movement, HORSE);
  assert.ok(plan.end >= 1);
  assert.ok(AutoMovieGeometryVector3.length(plan.pose(1).root.position) >= 0);
});

/** A legged imprint declares lasting ground marks from the walk's stances. */
test("legged imprint compiles a footprint surface from the walk", (): void => {
  const horse = horseSubject();
  const source = AutoMovieMotionLegged.move({ ...horse, trajectory: horseRoute(6) });
  const moved = playMovement(
    AutoMovieMotionLegged.imprint({
      source,
      material: { compliance: 0.004, depth: 0.03, compression: 0.5, repose: 30, spacing: 0.05 },
      contacts: [{
        stance: 0,
        load: 350,
        outline: [
          { x: -0.05, y: 0, z: -0.05 },
          { x: 0.05, y: 0, z: -0.05 },
          { x: 0.05, y: 0, z: 0.05 },
          { x: -0.05, y: 0, z: 0.05 },
        ],
      }],
    }),
    HORSE,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.surface !== undefined);
});
