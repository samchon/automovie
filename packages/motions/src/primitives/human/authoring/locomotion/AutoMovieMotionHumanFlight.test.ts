import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanFlight as Flight } from "./AutoMovieMotionHumanFlight";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts",
  line: 19,
  column: 3,
};

const PUSH: number = 0.4;
const APEX: number = 0.4;
const g: number = AutoMovieGeometryGravity.STANDARD;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

const world = (position: IAutoMovieVector3) => ({
  type: "world" as const,
  transform: { position, rotation: IDENTITY },
});

const TUCK: IAutoMovieMotionHumanExerciseKey.IShape = { both: { hip: 120, knee: 120 } };

function admitSingle<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `flight-${operation.type}`,
    location,
    performers: [
      humanPerformer(
        location,
        "a",
        [{
          name: operation.type,
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: operation.type, name: "flight" },
            parts: [],
            policy: {},
          },
          binding: { timing: { phases }, operands: { flight: operation } },
        }],
        { position: at, rotation: IDENTITY },
      ),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanFlight", () => {
  test("takeoff, arc and land execute a continuous course jump and return standing", () => {
    const launch = { type: "course" as const, start: "support" as const, apex: APEX };
    const takeoff = Flight.takeoff<"push" | "flight" | "land" | "start" | "end">({
      start: "start",
      time: "flight",
      feet: "both",
      launch,
    });
    assert.equal(takeoff.props.stroke, undefined);
    const authored = Flight.takeoff({ start: "start", time: "up", launch, feet: "left", stroke: { preferred: 60, maximum: 80 } });
    assert.deepEqual(authored.props.stroke, { preferred: 60, maximum: 80 });
    const fixed = Flight.takeoff({ start: "start", time: "up", launch, depth: 55, feet: "both" });
    assert.equal(fixed.props.stroke, undefined);
    assert.equal(fixed.props.depth, 55);
    const arc = Flight.arc<"push" | "flight" | "land" | "start" | "end">({
      start: "flight",
      end: "land",
      launch,
      landing: "feet",
    });
    const land = Flight.land<"push" | "flight" | "land" | "start" | "end">({
      time: "land",
      end: "end",
      feet: "both",
    });
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "flight-jump",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "jump",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "flightTakeoff", name: "takeoff" },
            parts: [
              { type: "input", operation: "flight", name: "arc", over: ["base"] },
              { type: "input", operation: "flightLand", name: "land", over: ["base"] },
            ],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "push", length: PUSH, fixed: true, event: false },
                { name: "flight", length: { type: "operation", operation: arc }, fixed: true, event: false },
                { name: "land", length: 0.4, fixed: true, event: false },
              ],
            },
            operands: { takeoff, arc, land },
          },
        }]),
      ],
    };
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const names = prepared.value.events.map(({ name }) => name);
    assert.ok(names.includes("takeoff"), names.join());
    assert.ok(names.includes("apex"), names.join());
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    const before = readPerformance(prepared.value, PUSH - 1e-4).performers[0]!.root.position;
    const after = readPerformance(prepared.value, PUSH + 1e-4).performers[0]!.root.position;
    assert.ok(
      AutoMovieGeometryVector3.distance(before, after) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    );
  });

  test("fall descends under gravity on its operation-timed clock and lands at the computed second", () => {
    const height: number = 6;
    const expectedSeconds: number = Math.sqrt((2 * height) / g);
    const fall = Flight.fall<"drop" | "start" | "end">({ start: "drop", end: "end" });
    const performance = admitSingle(
      fall,
      [{ name: "drop", length: { type: "operation", operation: fall }, fixed: true, event: false }],
      { x: 0, y: height, z: 0 },
    );
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.ok(Math.abs(prepared.value.interval.end - expectedSeconds) < 1e-6, `${prepared.value.interval.end} s`);
    const t: number = expectedSeconds / 2;
    const startY = readPerformance(prepared.value, 0).performers[0]!.root.position.y;
    const midY = readPerformance(prepared.value, t).performers[0]!.root.position.y;
    assert.ok(Math.abs(startY - midY - (g * t * t) / 2) < 1e-4, `${startY - midY} m`);
  });

  test("straight and tucked somersaults invert at the apex and return to the launch site", () => {
    const rotated = Flight.rotate<"air" | "start" | "end">({
      start: "start",
      end: "end",
      launch: { type: "course", start: "support", apex: APEX },
      landing: "feet",
      turns: { somersaults: 1 },
      shape: TUCK,
    });
    assert.equal(rotated.type, "flight");
    assert.deepEqual(rotated.props.shape, TUCK);
    const straight = Flight.rotate<"air" | "start" | "end">({
      start: "start",
      end: "end",
      launch: { type: "course", start: "support", apex: APEX },
      landing: "feet",
      turns: { somersaults: 1 },
      shape: "straight",
    });
    assert.equal(straight.props.shape, undefined);
    for (const operation of [rotated, straight]) {
      const performance = admitSingle(operation, [{ name: "air", length: { type: "operation", operation }, fixed: true }]);
      const prepared = motionSession().motion.author.prepare(performance);
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const { end } = prepared.value.interval;
      const root = (t: number) => readPerformance(prepared.value, t).performers[0]!.root;
      const apex = root(end / 2);
      const up = { x: 0, y: 1, z: 0 };
      assert.ok(AutoMovieGeometryQuaternion.rotateVector(apex.rotation, up).y < 0, JSON.stringify(apex));
      assert.ok(AutoMovieGeometryVector3.distance(root(0).position, root(end).position) <=
        AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
      assert.deepEqual(root(end / 2), apex);
    }
  });

  test("bounce, tether, impact and leap declare valid flight operations and refuse unbound services cleanly", () => {
    const bounce = Flight.bounce<"bout" | "start" | "end">({
      bed: { type: "root", entity: "bed" },
      keep: 0.5,
      push: 0.6,
      apex: 1,
      count: 2,
      stiffness: { linear: 20000, cubic: 0 },
      start: "start",
      end: "end",
    });
    assert.equal(bounce.type, "flightBounce");
    admitSingle(bounce, [{ name: "bout", length: { type: "operation", operation: bounce }, fixed: true }]);

    const tether = Flight.tether<"cord" | "start" | "end">({
      anchor: world({ x: 0, y: 4, z: 0 }),
      length: 1,
      stiffness: 3500,
      damping: 0,
      start: "start",
      end: "end",
    });
    assert.equal(tether.type, "flightTether");
    admitSingle(tether, [{ name: "cord", length: { type: "operation", operation: tether }, fixed: true }]);

    const impact = Flight.impact<"flight" | "land" | "start" | "end">({
      launch: { type: "velocity", velocity: { x: 0, y: 0.8, z: 0 } },
      land: "feet",
      start: "flight",
      time: "land",
      end: "end",
    });
    assert.equal(impact.type, "flightImpact");
    admitSingle(impact, [
      { name: "flight", length: 0.2, fixed: true },
      { name: "land", length: 0.8, fixed: true },
    ]);

    const leap = Flight.leap<"leave" | "touch" | "start" | "end">({
      start: "leave",
      time: "touch",
      end: "end",
      seat: { type: "site", entity: "seat", site: "seat" },
      push: { x: 0.1, y: 0, z: 0 },
    });
    assert.equal(leap.type, "flightLeap");
    admitSingle(leap, [
      { name: "leave", length: { type: "operation", operation: leap, end: "touchdown" }, fixed: true },
      { name: "touch", length: 1, fixed: true },
    ]);
  });
});
