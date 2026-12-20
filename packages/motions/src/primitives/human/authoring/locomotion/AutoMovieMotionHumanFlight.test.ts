import { AutoMovieCoreAir, AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryGravity, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { toHumanMotionError } from "../../../../internal/human-refusal-diagnostics/toHumanMotionError";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "./AutoMovieMotionHumanFlight";

const PUSH: number = 0.4;
const APEX: number = 0.4;
/** Time up and down the same height, from free fall. */
const AIR: number = (2 * Math.sqrt(2 * AutoMovieGeometryGravity.STANDARD * APEX)) / AutoMovieGeometryGravity.STANDARD;
const g: number = AutoMovieGeometryGravity.STANDARD;

type Sequence<Instant extends string> = IAutoMovieMotionHumanPhases.ISequence<Instant>;

const sequence = <Instant extends string>(
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
): Sequence<Instant> => ({ phases });

const single = <Instant extends string>(
  operation: IAutoMovieMotionHumanOperand<Instant | "start" | "end">,
): ReturnType<typeof AutoMovieMotionCompiler.human<Instant>> =>
  AutoMovieMotionCompiler.human<Instant>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });

const compileSingle = <Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  operation: IAutoMovieMotionHumanOperand<Instant | "start" | "end">,
  timing: Sequence<Instant>,
): ReturnType<ReturnType<typeof single<Instant>>> =>
  single(operation)(context, { timing, operands: [operation] });

const jump = AutoMovieMotionCompiler.human<"push" | "flight">({
  type: "human",
  timing: { type: "input" },
  base: { type: "input", operation: "flightTakeoff", index: 0 },
  parts: [{ type: "inputs", index: 0, over: [0], chained: true }],
  policy: {},
});

const jumpClock = (flight: IAutoMovieMotionHumanOperand<"push" | "flight" | "start" | "end">): Sequence<"push" | "flight"> =>
  sequence<"push" | "flight">([
    { name: "push", length: PUSH, event: false, fixed: true },
    { name: "flight", length: { type: "operation", operation: flight }, event: false, fixed: true },
  ]);

const names = (motion: IAutoMovieMotionHumanPrepared): string[] => motion.events.map(({ name }) => name);

const reader = (body: IAutoMovieMotionHumanBody, motion: IAutoMovieMotionHumanPrepared) =>
  evaluatorPrepareRead(body, { ...preparedMotion.of(motion.tracks), end: motion.end });

const rootAt = (
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  context: IAutoMovieMotionHumanActionContext,
  t: number,
): IAutoMovieVector3 => reader(body, motion)(t, [], undefined, context.entry.posture).root;

const world = (position: IAutoMovieVector3) => ({
  type: "world",
  transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
}) as const;

// FIG Women's Artistic Gymnastics Code 2025–2028 §8.1 requires included
// angles below 90° at both joints. For these two turns direct the gymnast
// to make an equilateral fold (60° included, 120° clinical flexion).
const tuck: IAutoMovieMotionHumanExerciseKey.IShape = { both: { hip: 120, knee: 120 } };

describe("AutoMovieMotionHumanFlight declarations in a composition", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("a push emits the takeoff and hands a continuous root to the flight after it", () => {
    const context = motionActionContext(body, {});
    const launch = { type: "course" as const, start: "support" as const, apex: APEX };
    const arc = AutoMovieMotionHumanFlight.arc<"push" | "flight" | "start" | "end">({
      start: "flight", end: "end", launch, landing: "feet",
    });
    const motion = requireMotionValue(jump(context, {
      timing: jumpClock(arc),
      operands: [AutoMovieMotionHumanFlight.takeoff<"push" | "flight" | "start" | "end">({
        start: "start", time: "flight", feet: "both", launch,
      })],
      groups: [[arc]],
    }));
    for (const name of ["takeoff", "apex"]) assert.ok(names(motion).includes(name), names(motion).join());
    const before = rootAt(body, motion, context, PUSH - 1e-5);
    const after = rootAt(body, motion, context, PUSH + 1e-5);
    const gap: number = AutoMovieGeometryVector3.distance(before, after);
    assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${gap} m at the release`);
  });

  test("a turning flight closes, peaks and opens", () => {
    const context = motionActionContext(body, {});
    const launch = { type: "course" as const, start: "support" as const, apex: APEX };
    const turned = AutoMovieMotionHumanFlight.rotate<"push" | "flight" | "start" | "end">({
      start: "flight", end: "end", launch, landing: "feet",
      turns: { somersaults: 1 }, shape: tuck,
    });
    const motion = requireMotionValue(jump(context, {
      timing: jumpClock(turned),
      operands: [AutoMovieMotionHumanFlight.takeoff<"push" | "flight" | "start" | "end">({
        start: "start", time: "flight", feet: "both", launch,
      })],
      groups: [[turned]],
    }));
    for (const name of ["closed", "apex", "opened"]) assert.ok(names(motion).includes(name), names(motion).join());
  });

  test("a fall comes down as gravity says", () => {
    const context = motionActionContext(body, {}, { at: { x: 0, y: 6, z: 0 } });
    const seconds: number = Math.sqrt((2 * 6) / g);
    const fall = AutoMovieMotionHumanFlight.fall<"drop" | "start" | "end">({ start: "drop", end: "end" });
    const fell = requireMotionValue(compileSingle(context, fall, sequence<"drop">([
      { name: "drop", length: seconds, event: false, fixed: true },
    ])));
    assert.ok(names(fell).includes("touchdown"), names(fell).join());
    const t: number = seconds / 2;
    const dropped: number = context.entry.posture.root.y - rootAt(body, fell, context, t).y;
    assert.ok(Math.abs(dropped - (g * t * t) / 2) < 1e-6, `${dropped} m`);
  });

  test("a fall timed from its own operation lands when its physics says", () => {
    const context = motionActionContext(body, {}, { at: { x: 0, y: 6, z: 0 } });
    const velocity: IAutoMovieVector3 = { x: 1, y: 0.4, z: 0.1 };
    const drag: number = 0.5;
    const fall = AutoMovieMotionHumanFlight.fall<"drop" | "start" | "end">({
      start: "drop", end: "end", drag, velocity,
    });
    const fell = requireMotionValue(compileSingle(context, fall, sequence<"drop">([
      { name: "drop", length: { type: "operation", operation: fall }, event: false, fixed: true },
    ])));
    const touchdown = fell.events.find(({ name }) => name === "touchdown");
    assert.ok(touchdown !== undefined, names(fell).join());
    assert.equal(touchdown.time, fell.end);
    const oracle = AutoMovieCoreAir.prepareProjectile({
      origin: { x: 0, y: 0, z: 0 },
      velocity,
      gravity: AutoMovieGeometryGravity.down(),
      drag: { coefficient: 1, area: drag, mass: context.body.massModel.mass },
    });
    const start = context.entry.posture.root;
    for (const share of [0, 0.35, 0.7, 1]) {
      const t: number = fell.end * share;
      const expected = oracle(t).position;
      const root = rootAt(body, fell, context, t);
      assert.ok(Math.abs(root.x - start.x - expected.x) < AutoMovieCoreFilmTolerance.REFINEMENT, `x at ${share}`);
      assert.ok(Math.abs(root.y - start.y - expected.y) < AutoMovieCoreFilmTolerance.REFINEMENT, `y at ${share}`);
      assert.ok(Math.abs(root.z - start.z - expected.z) < AutoMovieCoreFilmTolerance.REFINEMENT, `z at ${share}`);
    }
    assert.ok(
      Math.abs(oracle(fell.end).position.y + 6) < AutoMovieCoreFilmTolerance.REFINEMENT,
      `${oracle(fell.end).position.y} m`,
    );
  });

  test("a landing touches down on both feet and ends standing", () => {
    const context = motionActionContext(body, {}, {
      base: { kind: "airborne" },
      velocity: { x: 0, y: -0.8, z: 0 },
    });
    const land = AutoMovieMotionHumanFlight.land<"land" | "start" | "end">({ time: "start", end: "end" });
    const landed = requireMotionValue(compileSingle(context, land, sequence<"land">([
      { name: "land", length: 1, event: false, fixed: true },
    ])));
    assert.equal(landed.events.find(({ name }) => name === "touchdown")?.time, 0);
    assert.deepEqual(landed.contacts.map(({ part }) => part).sort(), ["leftFoot", "rightFoot"]);
    assert.equal(landed.ends?.kind, "standing");
  });

  test("a velocity-stated push, arc and rotation prepare what their launches declare", () => {
    const context = motionActionContext(body, {});
    const velocity: IAutoMovieVector3 = { x: 0, y: Math.sqrt(2 * g * APEX), z: 0.5 };
    const level = world(context.entry.posture.root);
    const arc = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
      land: level, landingPlacement: "height",
    });
    const flown = requireMotionValue(compileSingle(context, arc, sequence<"air">([
      { name: "air", length: AIR, event: false, fixed: true },
    ])));
    const rise: number = rootAt(body, flown, context, AIR / 2).y - rootAt(body, flown, context, 0).y;
    assert.ok(Math.abs(rise - APEX) < AutoMovieCoreFilmTolerance.REFINEMENT, `${rise} m`);

    const turned = AutoMovieMotionHumanFlight.rotate<"push" | "flight" | "start" | "end">({
      start: "flight", end: "end", launch: velocity, landing: "feet",
      turns: { somersaults: 1, twists: 0.5 }, shape: tuck,
    });
    const motion = requireMotionValue(jump(context, {
      timing: jumpClock(turned),
      operands: [AutoMovieMotionHumanFlight.takeoff<"push" | "flight" | "start" | "end">({
        start: "start", time: "flight", feet: "both", launch: velocity,
      })],
      groups: [[turned]],
    }));
    for (const name of ["takeoff", "closed", "apex", "opened"])
      assert.ok(names(motion).includes(name), names(motion).join());
    const apex = motion.events.find(({ name }) => name === "apex")!;
    const lift: number = rootAt(body, motion, context, apex.time).y - rootAt(body, motion, context, PUSH).y;
    assert.ok(Math.abs(lift - APEX) < AutoMovieCoreFilmTolerance.REFINEMENT, `${lift} m`);
  });

  test("a velocity-stated arc ends airborne over its whole clock", () => {
    const context = motionActionContext(body, {});
    const velocity: IAutoMovieVector3 = { x: 0, y: Math.sqrt(2 * g * APEX), z: 0.5 };
    const level = world(context.entry.posture.root);
    const arc = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
      land: level, landingPlacement: "height",
    });
    const timing = sequence<"air">([{ name: "air", length: AIR, event: false, fixed: true }]);
    const flown = requireMotionValue(compileSingle(context, arc, timing));
    assert.equal(flown.ends?.kind, "airborne");
    assert.deepEqual(flown.events, [{ name: "apex", time: velocity.y / g }]);
    const root = rootAt(body, flown, context, AIR);
    const fallen: number = velocity.y * AIR - (g * AIR * AIR) / 2;
    assert.ok(Math.abs(root.y - context.entry.posture.root.y - fallen) < 1e-9, `${root.y} m`);
  });

  test("a velocity-stated arc publishes its declared landing", () => {
    const context = motionActionContext(body, {});
    const velocity: IAutoMovieVector3 = { x: 0, y: Math.sqrt(2 * g * APEX), z: 0.5 };
    const level = world(context.entry.posture.root);
    const arc = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
      land: level, landingPlacement: "height",
    });
    const landed = requireMotionValue(compileSingle(context, arc, sequence<"air">([
      { name: "air", length: AIR, event: false, fixed: true },
    ])));
    assert.deepEqual(landed.events, [
      { name: "apex", time: velocity.y / g },
      { name: "land", time: AIR },
    ]);
    assert.equal(landed.ends, undefined);
  });

  test("a velocity-stated arc lands only on its declared height", () => {
    const context = motionActionContext(body, {});
    const velocity: IAutoMovieVector3 = { x: 0, y: Math.sqrt(2 * g * APEX), z: 0.5 };
    const root = context.entry.posture.root;
    const timing = sequence<"air">([{ name: "air", length: AIR, event: false, fixed: true }]);
    const exact = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
      land: world(root), landingPlacement: "height",
    });
    requireMotionValue(compileSingle(context, exact, timing));
    const missed = compileSingle(context, AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
      land: world({ ...root, y: root.y + 0.1 }), landingPlacement: "height",
    }), timing);
    if (missed.success) assert.fail("an arc that comes down off its landing was not refused");
    assert.ok(
      missed.errors.some((error) => error.axis.endsWith("land")),
      missed.errors.map((error) => error.axis).join(", "),
    );
  });

  test("an arc with no stated landing returns to the take-off level", () => {
    const context = motionActionContext(body, {});
    const velocity: IAutoMovieVector3 = { x: 0, y: Math.sqrt(2 * g * APEX), z: 0.5 };
    const arc = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: velocity,
    });
    const flown = requireMotionValue(compileSingle(context, arc, sequence<"air">([
      { name: "air", length: AIR, event: false, fixed: true },
    ])));
    assert.deepEqual(flown.events, [{ name: "apex", time: velocity.y / g }]);
    const root = rootAt(body, flown, context, AIR);
    assert.ok(
      Math.abs(root.y - context.entry.posture.root.y) < AutoMovieCoreFilmTolerance.REFINEMENT,
      `${root.y} m, not ${context.entry.posture.root.y} m`,
    );
  });

  test("an impact flies one ballistic arc from its delayed launch and lands both feet on its cue", () => {
    const speed: number = 0.8;
    const context = motionActionContext(body, {}, { offset: 7 });
    const impact = AutoMovieMotionHumanFlight.impact<"before" | "flight" | "land" | "start" | "end">({
      launch: { type: "velocity", velocity: { x: 0, y: speed, z: 0 } },
      land: "feet", start: "flight", time: "land", end: "end",
    });
    const timing = sequence<"before" | "flight" | "land">([
      { name: "before", length: 0.2, event: false, fixed: true },
      { name: "flight", length: (2 * speed) / g, event: false, fixed: true },
      { name: "land", length: 1, event: false, fixed: true },
    ]);
    const motion = requireMotionValue(compileSingle(context, impact, timing));
    const start: number = 0.2;
    const touch: number = start + (2 * speed) / g;
    const rise: number = rootAt(body, motion, context, start + speed / g).y - rootAt(body, motion, context, start).y;
    assert.ok(Math.abs(rise - speed ** 2 / (2 * g)) < 1e-10, `${rise} m`);
    assert.ok(Math.abs(rootAt(body, motion, context, touch).y - rootAt(body, motion, context, start).y) < 1e-10);
    assert.deepEqual(names(motion), ["launched", "landed"]);
    assert.equal(motion.events[1]!.time, touch);
    assert.equal(motion.ends?.kind, "standing");
    const back = compileSingle(context, AutoMovieMotionHumanFlight.impact<"before" | "flight" | "land" | "start" | "end">({
      launch: { type: "velocity", velocity: { x: 0, y: speed, z: 0 } },
      land: "back", start: "flight", time: "land", end: "end",
    }), timing);
    if (back.success) assert.fail("an impact on the back was not refused");
    assert.ok(back.errors[0]!.axis.endsWith("land"), back.errors[0]!.axis);
  });

  test("a course flight carries the flying point onto its target by its apex or its time", () => {
    const context = motionActionContext(body, {});
    const start = world(context.entry.posture.root);
    const rise: number = 0.2;
    const end = world({
      x: context.entry.posture.root.x + 0.6,
      y: context.entry.posture.root.y + rise,
      z: context.entry.posture.root.z + 1.5,
    });
    const course = { type: "course" as const, start, end, apex: APEX };
    const byApex = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: course, land: end,
    });
    const apexClock = sequence<"air">([
      { name: "air", length: { type: "operation", operation: byApex }, event: false, fixed: true },
    ]);
    const flown = requireMotionValue(compileSingle(context, byApex, apexClock));
    const vertical: number = Math.sqrt(2 * g * APEX);
    const seconds: number = vertical / g + Math.sqrt((2 * (APEX - rise)) / g);
    assert.ok(Math.abs(flown.end - seconds) < 1e-12, `${flown.end} s, not ${seconds} s`);
    const apex = flown.events.find(({ name }) => name === "apex");
    assert.ok(apex !== undefined, names(flown).join());
    assert.ok(Math.abs(apex.time - vertical / g) < 1e-12, `${apex.time} s`);
    const high: number = rootAt(body, flown, context, apex.time).y - context.entry.posture.root.y;
    assert.ok(Math.abs(high - APEX) < AutoMovieCoreFilmTolerance.REFINEMENT, `${high} m at the apex`);
    const arrived = rootAt(body, flown, context, flown.end);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(
        Math.abs(arrived[axis] - end.transform.position[axis]) < AutoMovieCoreFilmTolerance.REFINEMENT,
        `${axis}: ${arrived[axis]} m, not ${end.transform.position[axis]} m`,
      );

    const duration: number = 0.7;
    const timedCourse = { type: "course" as const, start, end, duration };
    const byTime = AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: timedCourse, land: end,
    });
    const timed = requireMotionValue(compileSingle(context, byTime, sequence<"air">([
      { name: "air", length: { type: "operation", operation: byTime }, event: false, fixed: true },
    ])));
    assert.equal(timed.end, duration);
    const timedArrival = rootAt(body, timed, context, timed.end);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(
        Math.abs(timedArrival[axis] - end.transform.position[axis]) < AutoMovieCoreFilmTolerance.REFINEMENT,
        `timed ${axis}: ${timedArrival[axis]} m`,
      );

    const fixedClock = sequence<"air">([{ name: "air", length: duration, event: false, fixed: true }]);
    const both = compileSingle(context, AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end",
      launch: { type: "course", start, end, apex: APEX, duration }, land: end,
    }), fixedClock);
    if (both.success) assert.fail("a course with both an apex and a time was not refused");
    assert.ok(both.errors[0]!.axis.endsWith("launch.apex"), both.errors[0]!.axis);
    const low = compileSingle(context, AutoMovieMotionHumanFlight.arc<"air" | "start" | "end">({
      start: "start", end: "end", launch: { type: "course", start, end, apex: 0.1 }, land: end,
    }), fixedClock);
    if (low.success) assert.fail("an apex below the rise was not refused");
    assert.ok(low.errors[0]!.axis.endsWith("launch.apex"), low.errors[0]!.axis);

    const pushedFlight = AutoMovieMotionHumanFlight.arc<"push" | "flight" | "start" | "end">({
      start: "flight", end: "end", launch: course, land: end,
    });
    const pushed = requireMotionValue(jump(context, {
      timing: jumpClock(pushedFlight),
      operands: [AutoMovieMotionHumanFlight.takeoff<"push" | "flight" | "start" | "end">({
        start: "start", time: "flight", feet: "both", launch: course,
      })],
      groups: [[pushedFlight]],
    }));
    const carried = rootAt(body, pushed, context, pushed.end);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(
        Math.abs(carried[axis] - end.transform.position[axis]) < AutoMovieCoreFilmTolerance.REFINEMENT,
        `pushed ${axis}: ${carried[axis]} m`,
      );
  });

  test("a trampoline bout reaches each measured apex over a bed that rides under the feet", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const context = motionActionContext(body, {}, {
      props: [{ subject: "bed", frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity }, points: {} }],
    });
    const bed = {
      bed: { type: "root", entity: "bed" },
      keep: 0.5,
      push: 0.6,
      apex: 1,
      count: 2,
      stiffness: { linear: 20000, cubic: 0 },
    } as const;
    const boutOperation = AutoMovieMotionHumanFlight.bounce<"bout" | "start" | "end">({
      ...bed, start: "start", end: "end",
    });
    const bout = requireMotionValue(compileSingle(context, boutOperation, sequence<"bout">([
      { name: "bout", length: { type: "operation", operation: boutOperation }, event: false, fixed: true },
    ])));
    assert.deepEqual(names(bout), ["takeoff0", "apex0", "touchdown0", "takeoff1", "apex1", "touchdown1"]);
    assert.equal(bout.ends?.kind, "standing");
    assert.equal(bout.flights, 2);
    const expectedHeights: readonly number[] = [0.6, 0.9];
    for (const k of [0, 1]) {
      const takeoff = bout.events.find(({ name }) => name === `takeoff${k}`)!.time;
      const apex = bout.events.find(({ name }) => name === `apex${k}`)!.time;
      const rise: number = rootAt(body, bout, context, apex).y - rootAt(body, bout, context, takeoff).y;
      assert.ok(Math.abs(rise - expectedHeights[k]!) < 1e-9, `flight ${k} rises ${rise} m`);
    }
    const short = compileSingle(context, boutOperation, sequence<"bout">([
      { name: "bout", length: 0.01, event: false, fixed: true },
    ]));
    if (short.success) assert.fail("a bout in too short a window was not refused");
  });

  test("a cord catches the fall at its slack length and turns it at the energy's depth", () => {
    const context = motionActionContext(body, {}, { at: { x: 1, y: 3, z: 2 }, offset: 15 });
    const origin = context.entry.pose.root!.translation;
    const slack: number = 0.3;
    const length: number = 1;
    const omega: number = 7;
    const anchor = { ...origin, y: origin.y + length - slack };
    const props = {
      anchor: world(anchor),
      length,
      stiffness: body.massModel.mass * omega ** 2,
      damping: 0,
    };
    const tether = AutoMovieMotionHumanFlight.tether<"wait" | "cord" | "start" | "end">({
      ...props, start: "cord", end: "end",
    });
    const timing = sequence<"wait" | "cord">([
      { name: "wait", length: 0.4, event: false, fixed: true },
      { name: "cord", length: 2, event: false, fixed: true },
    ]);
    const measuredTiming = sequence<"wait" | "cord">([
      { name: "wait", length: 0.4, event: false, fixed: true },
      { name: "cord", length: { type: "operation", operation: tether }, event: false, fixed: true },
    ]);
    const measured = requireMotionValue(compileSingle(context, tether, measuredTiming));
    const part = requireMotionValue(compileSingle(context, tether, timing));
    const taut: number = Math.sqrt((2 * slack) / g);
    const equilibrium: number = g / omega ** 2;
    const extension: number = equilibrium + Math.hypot(equilibrium, (g * taut) / omega);
    const turn: number = Math.atan2(g * taut, -omega * equilibrium) / omega;
    const lowest: number = taut + turn;
    const start: number = 0.4;
    assert.ok(Math.abs(measured.end - start - lowest) < 1e-12, `${measured.end} s`);
    assert.deepEqual(names(measured), ["taut", "lowest", "rebound"]);
    for (const [event, expected] of measured.events.map((event) => [
      event,
      event.name === "taut" ? start + taut : start + lowest,
    ] as const))
      assert.ok(Math.abs(event.time - expected) < 1e-12, `${event.name}: ${event.time} s, not ${expected} s`);
    assert.ok(Math.abs(rootAt(body, measured, context, start + taut / 2).y - (origin.y - slack / 4)) < 1e-10);
    assert.ok(Math.abs(rootAt(body, measured, context, start + lowest).y - (origin.y - slack - extension)) < 1e-10);
    assert.ok(rootAt(body, part, context, start + lowest + 0.1).y > rootAt(body, part, context, start + lowest).y);
    assert.deepEqual(
      [names(part), part.contacts.length, part.ends?.kind],
      [["taut", "lowest", "rebound"], 0, "airborne"],
    );
    const offAxis = compileSingle(context, AutoMovieMotionHumanFlight.tether<"wait" | "cord" | "start" | "end">({
      ...props, anchor: world({ ...anchor, x: origin.x + 0.1 }), start: "cord", end: "end",
    }), timing);
    const below = compileSingle(context, AutoMovieMotionHumanFlight.tether<"wait" | "cord" | "start" | "end">({
      ...props, stiffness: props.stiffness / 100, start: "cord", end: "end",
    }), timing);
    if (offAxis.success || below.success) assert.fail("an anchor off the axis or a path through the floor was not refused");
    assert.ok(offAxis.errors[0]!.axis.endsWith("anchor"), offAxis.errors[0]!.axis);
    assert.ok(below.errors[0]!.axis.endsWith("anchor"), below.errors[0]!.axis);
  });

  test("a leap from a moving seat inherits its velocity and lands on the measured cue", () => {
    const offset: number = 9;
    const drift: number = 0.9;
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const at = (x: number): IAutoMovieRigidTransform => ({ position: { x, y: 0.5, z: 0 }, rotation: identity });
    const fixture: IAutoMovieMotionHumanProp = {
      subject: "seat",
      frame: at(0),
      points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
      motion: (t: number): IAutoMovieRigidTransform => at(drift * (t - offset)),
    };
    const context = motionActionContext(body, {}, {
      at: { x: 0, y: 0.5, z: 0 },
      offset,
      props: [fixture],
      base: { kind: "seated" },
      supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: "seat", point: "seat" } }],
    });
    const seat = { type: "site", entity: "seat", site: "seat" } as const;
    const push = { x: 0.1, y: 0, z: 0 };
    const leap = AutoMovieMotionHumanFlight.leap<"hold" | "leave" | "touch" | "start" | "end">({
      start: "leave", time: "touch", end: "end", seat, push,
    });
    const timing = sequence<"hold" | "leave" | "touch">([
      { name: "hold", length: 0.2, event: false, fixed: true },
      { name: "leave", length: { type: "operation", operation: leap, end: "touchdown" }, event: false, fixed: true },
      { name: "touch", length: 1, event: false, fixed: true },
    ]);
    const detached: IAutoMovieMotionError = toHumanMotionError({
      kind: "affordance", axis: "seat", value: seat, performer: "a",
      reason: "the carrier lost its seat", fix: "release before detachment",
    }, offset + 0.2);
    type SiteReader = ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>>;
    const carrier: IAutoMovieMotionHumanPropReader = {
      ...context.prop("seat")!,
      prepareSite: (): SiteReader => (): ReturnType<SiteReader> =>
        ({ success: false, value: null, errors: [detached] }),
    };
    const unavailable = compileSingle(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => carrier },
      leap,
      timing,
    );
    if (unavailable.success) assert.fail("a detached seat was not refused");
    assert.deepEqual(unavailable.errors[0], detached);
    const part = requireMotionValue(compileSingle(context, leap, timing));
    const origin = context.entry.pose.root!.translation;
    const start: number = 0.2;
    const touchdown = part.events.find(({ name }) => name === "touchdown")!.time;
    const duration: number = touchdown - start;
    const mid = rootAt(body, part, context, start + duration / 2);
    assert.ok(Math.abs(rootAt(body, part, context, start / 2).x - (origin.x + (drift * start) / 2)) < 1e-7);
    assert.ok(Math.abs(mid.x - (origin.x + drift * start + duration / 2)) < 1e-7);
    assert.ok(Math.abs(mid.y - (origin.y - (g * duration ** 2) / 8)) < 1e-7);
    assert.deepEqual(names(part), ["left", "touchdown", "stood"]);
    const other = compileSingle(context, AutoMovieMotionHumanFlight.leap<"hold" | "leave" | "touch" | "start" | "end">({
      start: "leave", time: "touch", end: "end", seat: { ...seat, site: "wrong" }, push,
    }), timing);
    const mistimed = compileSingle(context, AutoMovieMotionHumanFlight.leap<"hold" | "leave" | "touch" | "start" | "end">({
      start: "hold", time: "touch", end: "end", seat, push,
    }), timing);
    if (other.success || mistimed.success) assert.fail("a wrong seat or a mistimed touchdown was not refused");
    assert.ok(other.errors[0]!.axis.endsWith("seat"), other.errors[0]!.axis);
    assert.ok(mistimed.errors[0]!.axis.endsWith("time"), mistimed.errors[0]!.axis);
  });

  test("a push off one foot is refused on the operation path", () => {
    const context = motionActionContext(body, {});
    const refused = compileSingle(context, AutoMovieMotionHumanFlight.takeoff<"push" | "air" | "start" | "end">({
      start: "push", time: "air", feet: "left",
      launch: { type: "course", start: "support", apex: APEX },
    }), sequence<"push" | "air">([
      { name: "push", length: PUSH, event: false, fixed: true },
      { name: "air", length: AIR, event: false, fixed: true },
    ]));
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "operands[0].feet");
  });
});
