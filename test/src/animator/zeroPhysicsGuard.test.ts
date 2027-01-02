import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMassMovement,
  AutoMovieKinematicsMassSupport,
} from "@automovie/kinematics";
import { AutoMovieMotionWalk } from "@automovie/motions";
import {
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { countWork } from "../benchmarks/motion/internal/countWork.ts";
import { axisAngleQuaternion } from "./internal/axisAngleQuaternion.ts";
import { createAircraftRig } from "./internal/createAircraftRig.ts";
import { createBipedRig } from "./internal/createBipedRig.ts";
import { createDeckRig } from "./internal/createDeckRig.ts";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const FACING_BACK: IAutoMovieQuaternion = axisAngleQuaternion(
  { x: 0, y: 1, z: 0 },
  Math.PI,
);
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

const FORBIDDEN_PHYSICS_SERVICES: readonly string[] = [
  "stagingCompilation.mass",
  "stagingCompilation.flight",
  "stagingCompilation.loose",
  "stagingCompilation.lag",
  "stagingCompilation.loadReader",
];

function assertZeroPhysicsEvents(
  work: Readonly<Record<string, number>>,
  scenario: string,
): void {
  for (const service of FORBIDDEN_PHYSICS_SERVICES) {
    for (const [key, count] of Object.entries(work)) {
      if (key.startsWith(`${service}.`) && count > 0)
        assert.fail(`${scenario} unexpectedly invoked forbidden physics service ${key} (${count} times)`);
    }
  }
}

function buildWorkloads(): readonly { readonly name: string; readonly staging: IAutoMovieStaging }[] {
  const biped = createBipedRig("biped");
  const floor = createDeckRig("floor", 12);
  const plane = createAircraftRig("plane");

  const walk: IAutoMovieStaging = {
    type: "staging",
    id: "guard-walk",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("stop"),
    bodies: [
      { id: "floor", fixed: true, rig: floor, start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } } },
      { id: "a", rig: biped, start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } } },
      { id: "b", rig: biped, start: { in: { type: "world" }, place: { position: { x: 1.5, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2.5 } },
      AutoMovieMotionWalk.flat({ id: "walkA", from: instantRef("start"), body: "a", distance: 1.25, steps: 4, duration: 2.5 }),
      AutoMovieMotionWalk.flat({ id: "walkB", from: instantRef("start"), body: "b", distance: 1.25, steps: 4, duration: 2.5 }),
    ],
  };

  const punch: IAutoMovieStaging = {
    type: "staging",
    id: "guard-punch",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("stop"),
    bodies: [
      { id: "partner", fixed: true, rig: biped, start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0.56 }, rotation: FACING_BACK } } },
      { id: "striker", fixed: true, rig: biped, start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "hit", at: { type: "second", second: 0.6 } },
      { type: "instant", id: "stop", at: { type: "second", second: 1.0 } },
      {
        type: "goal",
        id: "jab",
        when: { type: "moment", at: instantRef("hit") },
        approach: { from: instantRef("start") },
        aim: {
          type: "frame",
          frame: { type: "body", body: "striker", frame: "rightKnuckles" },
          in: { type: "body", body: "partner", frame: "leftCheek" },
          hold: {
            x: { type: "held", value: 0 },
            y: { type: "held", value: 0 },
            z: { type: "held", value: 0 },
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        },
      },
    ],
  };

  const turn: IAutoMovieStaging = {
    type: "staging",
    id: "guard-turn",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.01, angle: 0.5, time: 0.001 },
    end: instantRef("t2"),
    bodies: [
      { id: "plane", rig: plane, start: { in: { type: "world" }, place: { position: { x: 0, y: 50, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "t0", at: { type: "second", second: 0 } },
      { type: "instant", id: "t1", at: { type: "second", second: 1.0 } },
      { type: "instant", id: "t2", at: { type: "second", second: 2.0 } },
      {
        type: "base",
        id: "turnArc",
        body: "plane",
        during: { type: "interval", from: instantRef("t0"), to: instantRef("t2") },
        pace: { type: "keyed" },
        keys: [],
        root: {
          in: { type: "world" },
          keys: [
            { at: instantRef("t0"), place: { position: { x: 0, y: 50, z: 0 }, rotation: IDENTITY } },
            {
              at: instantRef("t1"),
              place: {
                position: { x: 20, y: 50, z: 40 },
                rotation: axisAngleQuaternion({ x: 0, y: 0, z: 1 }, Math.PI / 6),
              },
            },
            { at: instantRef("t2"), place: { position: { x: 50, y: 50, z: 60 }, rotation: IDENTITY } },
          ],
        },
      },
    ],
  };

  const jump: IAutoMovieStaging = {
    type: "staging",
    id: "guard-jump",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("t2"),
    bodies: [
      { id: "jumper", rig: biped, start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "t0", at: { type: "second", second: 0 } },
      { type: "instant", id: "t1", at: { type: "second", second: 0.5 } },
      { type: "instant", id: "t2", at: { type: "second", second: 1.0 } },
      {
        type: "base",
        id: "jumpArc",
        body: "jumper",
        during: { type: "interval", from: instantRef("t0"), to: instantRef("t2") },
        pace: { type: "keyed" },
        keys: [],
        root: {
          keys: [
            { at: instantRef("t0"), place: { position: ZERO, rotation: IDENTITY } },
            { at: instantRef("t1"), place: { position: { x: 0, y: 0.7, z: 0.4 }, rotation: IDENTITY } },
            { at: instantRef("t2"), place: { position: { x: 0, y: 0, z: 0.8 }, rotation: IDENTITY } },
          ],
        },
      },
    ],
  };

  return [
    { name: "two-person-walk", staging: walk },
    { name: "moving-target-punch", staging: punch },
    { name: "banked-aircraft-turn", staging: turn },
    { name: "authored-jump", staging: jump },
  ];
}

describe("Animator acceptance — Zero-physics work-count guard", (): void => {
  test.each(buildWorkloads())(
    "$name compilation executes ZERO moveMass, fly, readSupports, or simulateLoose work",
    ({ name, staging }): void => {
      const spyMassMove = vi.spyOn(AutoMovieKinematicsMassMovement, "move");
      const spySupportMeasure = vi.spyOn(AutoMovieKinematicsMassSupport, "measure");
      const spyFlight = vi.spyOn(AutoMoviePhysicsFlight, "fly");
      const spyLooseSim = vi.spyOn(AutoMoviePhysicsLooseSimulation, "simulate");
      const counter = countWork();
      const compiler = new AutoMovieCompiler({ observe: counter.observe });
      try {
        const compiled = compiler.staging.compile({ staging });
        const events = counter.workSinceLast();
        // Zero physics must hold on EVERY path, even before asserting clean compile status.
        assertZeroPhysicsEvents(events, name);
        assert.equal(spyMassMove.mock.calls.length, 0, `${name}: AutoMovieKinematicsMassMovement.move must never run`);
        assert.equal(spySupportMeasure.mock.calls.length, 0, `${name}: AutoMovieKinematicsMassSupport.measure must never run`);
        assert.equal(spyFlight.mock.calls.length, 0, `${name}: AutoMoviePhysicsFlight.fly must never run`);
        assert.equal(spyLooseSim.mock.calls.length, 0, `${name}: AutoMoviePhysicsLooseSimulation.simulate must never run`);
        assert.ok(compiled.success && compiled.value !== null, `${name}: ${compiled.success ? "" : JSON.stringify(compiled.errors)}`);
        assert.ok(
          (events["stagingCompilation.reading.execute"] ?? 0) >= 1,
          `${name}: expected staging reading execution`,
        );
        assert.ok(
          (events["stagingCompilation.motion.execute"] ?? 0) >= 1,
          `${name}: expected motion writing execution`,
        );
      } finally {
        compiler.close();
        spyMassMove.mockRestore();
        spySupportMeasure.mockRestore();
        spyFlight.mockRestore();
        spyLooseSim.mockRestore();
      }
    },
  );

  test("negative control: explicit compiler.staging.loads triggers loadReader only when explicitly requested", (): void => {
    const controlCounter = countWork();
    const controlCompiler = new AutoMovieCompiler({ observe: controlCounter.observe });
    try {
      const staging = buildWorkloads().find(({ name }) => name === "authored-jump")!.staging;
      const compiled = controlCompiler.staging.compile({ staging });
      assert.ok(compiled.success);
      assertZeroPhysicsEvents(controlCounter.workSinceLast(), "control-compile");

      controlCompiler.staging.loads({ staging, second: 0.5, side: "right" });
      const loadEvents = controlCounter.workSinceLast();
      assert.equal(
        loadEvents["stagingCompilation.loadReader.execute"],
        1,
        "Negative control must prove observer detects explicit loadReader execution",
      );
    } finally {
      controlCompiler.close();
    }
  });
});
