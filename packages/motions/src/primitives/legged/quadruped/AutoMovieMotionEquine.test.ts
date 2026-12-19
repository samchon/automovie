import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEquine,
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
import { horseSubject } from "../../../internal/test/motions/leggedSubject";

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
  ["rear", () => AutoMovieMotionEquine.rear({ ...phases(), pitch: 30 })],
  ["buck", () => AutoMovieMotionEquine.buck({ ...phases(), pitch: 12, count: 2 })],
  ["shift", () => AutoMovieMotionEquine.shift({ ...phases(), shift: { x: 0.1, y: 0, z: 0.05 } })],
  ["startle", () => AutoMovieMotionEquine.startle(phases())],
  ["baulk", () => AutoMovieMotionEquine.baulk(phases())],
  ["setBack", () => AutoMovieMotionEquine.setBack({ ...phases(), pitch: 20 })],
  ["air", () => AutoMovieMotionEquine.air({ ...phases(), air: "pesade" })],
  ["courbette", () => AutoMovieMotionEquine.courbette({ ...phases(), leaps: 2 })],
  ["capriole", () => AutoMovieMotionEquine.capriole(phases())],
  ["bow", () => AutoMovieMotionEquine.bow({ ...sided(), stretch: 0.3 })],
  ["stepAside", () => AutoMovieMotionEquine.stepAside({ ...sided(), width: 0.4 })],
  ["hop", () => AutoMovieMotionEquine.hop({ ...phases(), count: 2, length: 0.2 })],
  ["spin", () => AutoMovieMotionEquine.spin({ ...phases(), degrees: 30, about: "haunches" })],
  ["strike", () => AutoMovieMotionEquine.strike({ ...sided(), point: { x: 0, y: 1, z: 1 } })],
  [
    "kick",
    () =>
      AutoMovieMotionEquine.kick({
        ...phases(),
        points: { left: { x: -0.2, y: 0.9, z: -0.8 }, right: { x: 0.2, y: 0.9, z: -0.8 } },
      }),
  ],
  [
    "fall",
    () => {
      const horse = horseSubject();
      return AutoMovieMotionEquine.fall({
        ...horse,
        trajectory: horse.route(6),
        side: "left",
        start: 0,
        drop: 0.5,
        still: 0.5,
        rise: 1,
      });
    },
  ],
  ["rise", () => AutoMovieMotionEquine.rise({ ...horseSubject(), start: 0, end: 1, side: "left" })],
  ["kneel", () => AutoMovieMotionEquine.kneel(phases())],
  ["lie", () => AutoMovieMotionEquine.lie({ ...phases(), side: "left" })],
  ["lift", () => AutoMovieMotionEquine.lift(limbed())],
  ["cowKick", () => AutoMovieMotionEquine.cowKick(sided())],
  ["rest", () => AutoMovieMotionEquine.rest(sided())],
  ["paw", () => AutoMovieMotionEquine.paw({ ...sided(), strokes: 2 })],
  ["stamp", () => AutoMovieMotionEquine.stamp(limbed())],
  ["campOut", () => AutoMovieMotionEquine.campOut(phases())],
  ["carry", () => AutoMovieMotionEquine.carry({ ...phases(), carriage: "flehmen" })],
  ["tail", () => AutoMovieMotionEquine.tail({ ...phases(), carriage: "swish" })],
  ["shake", () => AutoMovieMotionEquine.shake(phases())],
  [
    "twitch",
    () =>
      AutoMovieMotionEquine.twitch({
        ...horseSubject(),
        at: TARGET,
        start: 0,
        duration: 1,
        amplitude: 0.01,
      }),
  ],
];

test.each(EQUINE_ACTS)("equine act %s compiles over its authored phases", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, "leggedPose", name);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(movement);
  assert.ok(plan.end > plan.start, `${name}: ${plan.start}..${plan.end}`);
});

test("equine acts carry the trunk by the authored pitch, shift, turn and hops, the airs at their cited angles", (): void => {
  const posed = AutoMovieCoreEntity.prepare(horseSubject().entity);
  /** The trunk's world frame at a second of the played act. */
  const trunk = (movement: IAutoMovieMotionMovement, at: (plan: IAutoMovieMotionEntityPlan) => number) => {
    const plan: IAutoMovieMotionEntityPlan = playMovementRig(movement);
    return posed.pose(plan.pose(at(plan))).links.trunk;
  };
  const forward = (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  /** Degrees the trunk's forward axis rises from the start to the middle of the hold. */
  const pitched = (movement: IAutoMovieMotionMovement): number => {
    const [start, held] = [trunk(movement, () => 0), trunk(movement, () => HOLD)];
    return (Math.asin(forward(held.rotation).y) - Math.asin(forward(start.rotation).y)) * 180 / Math.PI;
  };
  /** Metres the trunk moves from the start to the middle of the hold. */
  const shifted = (movement: IAutoMovieMotionMovement): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(trunk(movement, () => HOLD).position, trunk(movement, () => 0).position);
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
    AutoMovieCoreVector3.distance(actual, expected) <= AutoMovieCoreFilmTolerance.SITE;
  const ANGLE: number = AutoMovieCoreFilmTolerance.SITE_ATTITUDE;
  assert.deepEqual(
    {
      rear: [30, 15].map((pitch) => near(pitched(AutoMovieMotionEquine.rear({ ...phases(), pitch })), pitch, ANGLE)),
      // Pesade 45 degrees, levade the middle of its 30 to 35 (IFCE Equipedia).
      air: ([["pesade", 45], ["levade", 32.5]] as const).map(([air, pitch]) => near(pitched(AutoMovieMotionEquine.air({ ...phases(), air })), pitch, ANGLE)),
      shift: [{ x: 0.1, y: 0, z: 0.05 }, { x: -0.05, y: -0.03, z: 0 }].map((shift) => nearVector(shifted(AutoMovieMotionEquine.shift({ ...phases(), shift })), shift)),
      // The startle's cited drop and draw back (doi:10.5187/jast.2021.e51).
      startle: nearVector(shifted(AutoMovieMotionEquine.startle(phases())), { x: 0, y: -0.05, z: -0.06 }),
      // The baulk braces back and down against going forward, never sideways.
      baulk: ((brace: IAutoMovieVector3) => brace.z < -AutoMovieCoreFilmTolerance.SITE && brace.y < 0 && Math.abs(brace.x) <= AutoMovieCoreFilmTolerance.SITE)(
        shifted(AutoMovieMotionEquine.baulk(phases())),
      ),
      spin: [30, -15].map((degrees) => near(ended(AutoMovieMotionEquine.spin({ ...phases(), degrees, about: "haunches" })).turn, degrees, ANGLE)),
      hop: [[2, 0.2], [1, 0.3]].map(([count, length]) => near(ended(AutoMovieMotionEquine.hop({ ...phases(), count: count!, length: length! })).ahead, count! * length!, AutoMovieCoreFilmTolerance.SITE)),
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
    ...subject,
    seed: "idle",
    start: 0,
    end: 4,
    acts: {
      rest: [AutoMovieMotionEquine.rest({ ...subject, start: 0, entry: 0.5, hold: 1, exit: 0.5, side: "left" })],
    },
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
    locked: true,
  });
  assert.equal(movement.type, "hitch");
  assert.equal(movement.passes.length, 5);
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

const FACE_ACTS: readonly ActCase[] = [
  ["ears", () => AutoMovieMotionEquineFace.ears({ ...phases(), ears: { left: "forward", right: "pinned" } })],
  ["jaw-chew", () => AutoMovieMotionEquineFace.jaw({ ...phases(), action: "chew" })],
  ["jaw-yawn", () => AutoMovieMotionEquineFace.jaw({ ...phases(), action: "yawn" })],
  ["lip", () => AutoMovieMotionEquineFace.lip({ ...phases(), action: "curl" })],
  ["muzzle", () => AutoMovieMotionEquineFace.muzzle({ ...phases(), point: { x: 0.3, y: 0.8, z: 0.6 } })],
  [
    "threaten",
    () => AutoMovieMotionEquineFace.threaten({ ...phases(), turns: { neck: [0, 10, 0], head: [0, 5, 0] } }),
  ],
  [
    "respond",
    () => {
      const { start, entry: _entry, hold: _hold, exit: _exit, ...subject } = phases();
      return AutoMovieMotionEquineFace.respond({
        ...subject,
        start,
        turns: { neck: [0, 10, 0], head: [0, 5, 0] },
      });
    },
  ],
];

test.each(FACE_ACTS)("equine face %s compiles its authored expression", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, "leggedPose", name);
  const plan = playMovementRig(movement);
  assert.ok(plan.end > plan.start, `${name}: ${plan.start}..${plan.end}`);
});

/** A chew shakes the jaw over the hold the compiler lays out, which alone reads the act's clock. */
test("equine face jaw chews over the compiler's hold", (): void => {
  const subject = horseSubject();
  const reads = (action: IAutoMovieMotionEquine.IJaw["action"]) => {
    const counts = { start: 0, entry: 0, hold: 0, exit: 0 };
    const movement = AutoMovieMotionEquineFace.jaw({
      ...subject,
      action,
      get start(): number { counts.start++; return 0; },
      get entry(): number { counts.entry++; return 0.5; },
      get hold(): number { counts.hold++; return 1; },
      get exit(): number { counts.exit++; return 0.5; },
    });
    return { counts, shakes: movement.shakes ?? [] };
  };
  const chew = reads("chew");
  // The hold runs from the end of the 0.5 s entry for 1 s.
  assert.deepEqual(chew.shakes.map(({ links, start, end }) => [links, start, end]), [[["jaw"], 0.5, 1.5]]);
  assert.deepEqual(chew.counts, reads("open").counts);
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
      cue: 0.5,
      focused: 1,
      turns: { head: [0, 20, 0] },
      seated: 2,
    })],
  ["shake", () =>
    AutoMovieMotionQuadruped.shake({
      ...horseSubject(),
      window: { links: ["head"], start: 0, end: 1, rate: 3, amplitude: 9 },
    })],
];

test.each(QUADRUPED_ACTS)("quadruped act %s compiles its posture keys", (name, build): void => {
  const movement = build();
  assert.equal(movement.type, "leggedPose", name);
  const plan = playMovementRig(movement);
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
  const plan = playMovementRig(faced);
  assert.ok(plan.end > plan.start);
});

/** Positioned legged planning publishes the walk's footfalls along the route. */
test("legged plan compiles the horse walk route", (): void => {
  const horse = horseSubject();
  const plan = playMovementRig(
    AutoMovieMotionLegged.plan({ ...horse, trajectory: horse.route(6) }),
  );
  assert.ok(plan.end > 0);
  assert.ok(plan.cycles.some(({ name }) => name === "stride"));
});

/** Keyed legged poses compile the horse through an authored stand and turn. */
test("legged pose compiles authored keys on the horse rig", (): void => {
  const movement = AutoMovieMotionLegged.pose({
    ...horseSubject(),
    keys: [
      { time: 0, posture: "stand" },
      { time: 1, posture: "stand", turns: { head: [0, 12, 0] } },
    ],
  });
  const plan = playMovementRig(movement);
  assert.ok(plan.end >= 1);
  assert.ok(AutoMovieCoreVector3.length(plan.pose(1).root.position) >= 0);
});

/** A legged imprint declares lasting ground marks from the walk's stances. */
test("legged imprint compiles a footprint surface from the walk", (): void => {
  const horse = horseSubject();
  const source = AutoMovieMotionLegged.plan({ ...horse, trajectory: horse.route(6) });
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
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.surface !== undefined);
});
