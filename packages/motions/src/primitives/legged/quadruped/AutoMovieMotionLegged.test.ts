import {
  AutoMovieArchetypeCamel,
  AutoMovieArchetypeCat,
  AutoMovieArchetypeDog,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionLeggedFootfallsOutput,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import {
  type IMovementModel,
  movementModel,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { walkingTable } from "../../../internal/test/motions/walkingTable";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

type Kind = "dog" | "cat" | "camel";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts",
  line: 61,
  column: 19,
};

function course(kind: Kind) {
  const table = walkingTable(kind);
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 6 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  };
  return { table, trajectory };
}

function dog(id: string): IMovementModel {
  return movementModel(AutoMovieArchetypeDog.create({ location: { file: "packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts", line: 46, column: 24 }, id, mass: 22, cohort: "pet", tempo: 0 }));
}

/** Footfall timing can run without fitting a pose or asking for a surface. */
function footfalls(kind: Kind, tempo: number): IAutoMovieMotionLeggedFootfallsOutput["value"] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const animal = kind === "dog" ? dog("dog") : kind === "cat"
    ? movementModel(AutoMovieArchetypeCat.create({ location: { file: "packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts", line: 54, column: 21 }, id: "cat" }, 3))
    : movementModel(AutoMovieArchetypeCamel.create({ location: { file: "packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts", line: 55, column: 21 }, ...AutoMovieArchetypeCamel.REFERENCE, id: "camel" }, 3));
  const submitted = compiler.replace([animal.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const program = compiler.motion.program({
    type: "program", id: "walk", location,
    parameters: [{ type: "leggedTiming", name: "walk" }],
    commands: [
      { type: "solve", id: "timing", location, law: { type: "leggedTiming", timing: "walk" } },
      { type: "solve", id: "steps", location, law: { type: "leggedFootfalls", timing: "timing" } },
    ],
    outputs: ["steps"],
  });
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  const { table, trajectory } = course(kind);
  const bound = program.value.bind([{
    type: "leggedTiming", name: "walk",
    value: {
      type: "model", table, trajectory, model: animal.reference, tempo,
    },
  }]);
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  const output = bound.value[0];
  assert.ok(output?.type === "leggedFootfalls");
  return output.value;
}

function fitted(tempo: number, mismatch: boolean) {
  const model = dog("dog");
  const other = movementModel(AutoMovieArchetypeCat.create({ location: { file: "packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts", line: 83, column: 31 }, id: "cat" }, 3));
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const submission = compiler.replace([model.declaration, other.declaration]);
  if (!submission.success) assert.fail(JSON.stringify(submission.errors));
  const program = compiler.motion.program({
    type: "program", id: "walk", location,
    parameters: [
      { type: "leggedTiming", name: "walk" },
      { type: "leggedSupport", name: "support" },
    ],
    commands: [
      { type: "solve", id: "timing", location, law: { type: "leggedTiming", timing: "walk" } },
      { type: "solve", id: "steps", location, law: { type: "leggedFootfalls", timing: "timing" } },
      { type: "solve", id: "move", location, law: { type: "leggedMove", timing: "timing", support: "support" } },
    ],
    outputs: ["steps", "move"],
  });
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  return program.value.bind([
    {
      type: "leggedTiming", name: "walk",
      value: { type: "model", model: model.reference, tempo, ...course("dog") },
    },
    {
      type: "leggedSupport", name: "support",
      model: mismatch ? other.reference : model.reference,
      ground: { type: "plane", height: 0 },
    },
  ]);
}

function fittedPose(tempo: number): IAutoMovieMotionPose<string> {
  const bound = fitted(tempo, false);
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  const [steps, move] = bound.value;
  assert.ok(steps?.type === "leggedFootfalls" && move?.type === "leggedMove");
  if (!steps.value.success) assert.fail(JSON.stringify(steps.value.errors));
  if (!move.value.success) assert.fail(JSON.stringify(move.value.errors));
  assert.deepEqual(move.value.value.footfalls.strides, steps.value.value.strides);
  return move.value.value.plan.pose(1);
}

test("timing from a dog cannot drive the support of a different animal", () => {
  const bound = fitted(0, true);
  if (!bound.success) {
    assert.ok(bound.errors.length > 0);
    return;
  }
  const move = bound.value[1];
  assert.ok(move?.type === "leggedMove" && !move.value.success);
  assert.ok(move.value.errors.length > 0);
});

/** Seconds of the walk stride the plan opens with. */
function strideTime(kind: Kind, tempo: number): number {
  const planned: IAutoMovieMotionLeggedFootfallsOutput["value"] = footfalls(kind, tempo);
  if (!planned.success) assert.fail(planned.errors[0]!.reason);
  const stride = planned.value.strides[0]!;
  assert.equal(stride.gait, "walk");
  return stride.end - stride.start;
}

test("a tempo outside -1 to 1 is refused at the body's tempo", (): void => {
  for (const kind of ["dog", "cat", "camel"] as const) {
    const refused: IAutoMovieMotionLeggedFootfallsOutput["value"] = footfalls(kind, 10);
    assert.ok(!refused.success, kind);
    assert.equal(refused.errors[0]!.axis, "body.tempo", kind);
  }
});

test("a dog's or cat's tempo places its walk stride within the measured spread", (): void => {
  for (const kind of ["dog", "cat"] as const) {
    const usual: number = strideTime(kind, 0);
    assert.ok(strideTime(kind, 1) > usual, kind);
    assert.ok(strideTime(kind, -1) < usual, kind);
  }
});

test("a dog's tempo changes the pose of its fitted walk", (): void => {
  assert.notDeepEqual(fittedPose(1).links, fittedPose(0).links);
});

test("a dog's tempo changes the pose of its legged movement", (): void => {
  const pose = (tempo: number): IAutoMovieMotionPose<string> => {
    const model = dog("walker");
    return playMovementRig(AutoMovieMotionLegged.move({
      ...course("dog"), model: model.reference, tempo,
      ground: { type: "plane", height: 0 },
    }), model).pose(1);
  };
  assert.notDeepEqual(pose(1).links, pose(0).links);
});

test("a camel's walk, with no measured spread, keeps its stride time at any tempo", (): void => {
  const usual: number = strideTime("camel", 0);
  assert.equal(strideTime("camel", 1), usual);
  assert.equal(strideTime("camel", -1), usual);
});
