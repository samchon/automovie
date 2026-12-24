import {
  AutoMovieArchetypeCamel,
  AutoMovieArchetypeCat,
  AutoMovieArchetypeDog,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionLeggedFootfallsOutput,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { walkingTable } from "../../../internal/test/motions/walkingTable";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

type Kind = "dog" | "cat" | "camel";

const location = here();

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
  return movementModel(AutoMovieArchetypeDog.create({ location: here(), id, mass: 22, cohort: "pet", tempo: 0 }));
}

/** Footfall timing can run without fitting a pose or asking for a surface. */
function footfalls(kind: Kind, tempo: number): IAutoMovieMotionLeggedFootfallsOutput["value"] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const animal = kind === "dog" ? dog("dog") : kind === "cat"
    ? movementModel(AutoMovieArchetypeCat.create({ location: here(), id: "cat" }, 3))
    : movementModel(AutoMovieArchetypeCamel.create({ location: here(), ...AutoMovieArchetypeCamel.REFERENCE, id: "camel" }, 3));
  const submitted = compiler.replace([animal.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const program = compiler.motion.author.program({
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

function fitted(tempo: number, mismatch: boolean, path = course("dog"), model = dog("dog")) {
  const other = movementModel(AutoMovieArchetypeCat.create({ location: here(), id: "cat" }, 3));
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const submission = compiler.replace([model.declaration, other.declaration]);
  if (!submission.success) assert.fail(JSON.stringify(submission.errors));
  const program = compiler.motion.author.program({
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
      value: { type: "model", model: model.reference, tempo, ...path },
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

test("a dog's, a cat's and a camel's fore foot lands its measured share of the stride after the hind foot of its side", (): void => {
  for (const [kind, lag] of [["dog", 0.15], ["cat", 0.1695], ["camel", 0.1429]] as const) {
    const planned = footfalls(kind, 0);
    if (!planned.success) assert.fail(planned.errors[0]!.reason);
    const { stances } = planned.value;
    const stride: number = strideTime(kind, 0);
    for (const side of ["left", "right"] as const) {
      const hinds = stances.filter(({ effector, start }) => effector === `${side}Hind` && start > 0);
      const steps: number[] = hinds.flatMap((hind) => {
        const fore = stances.find(({ effector, start }) => effector === `${side}Fore` && start >= hind.start);
        return fore === undefined ? [] : [(fore.start - hind.start) / stride];
      });
      assert.ok(steps.length > 0, `${kind} ${side}`);
      for (const share of steps) assert.ok(Math.abs(share - lag) < 1e-4, `${kind} ${side}: ${share}`);
    }
  }
});

test("a camel's walk, with no measured spread, keeps its stride time at any tempo", (): void => {
  const usual: number = strideTime("camel", 0);
  assert.equal(strideTime("camel", 1), usual);
  assert.equal(strideTime("camel", -1), usual);
});

/** Seconds of the first stride of a dog's gait read at a height, one table for both. */
function sized(table: AutoMovieMotionQuadrupedGait.ITable, withers: number, speed: number): number {
  const planned = playMovement(AutoMovieMotionLegged.plan({
    table, body: { withers, hip: 0.6 * withers },
    trajectory: {
      start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 6 }],
      cruise: speed, startSpeed: speed, endSpeed: speed,
    },
  }));
  if (!planned.success) assert.fail(JSON.stringify(planned.errors));
  const steps: number[] = planned.value.bodies[0]!.instants
    .filter(({ name }) => name.startsWith("leftForeOn")).map(({ time }) => time);
  return steps[1]! - steps[0]!;
}

test("a dog of another height walks and trots at its own clock when the table scales, and at the table's when it does not", (): void => {
  const pose = {
    reference: 0.6, bob: 0, nod: { range: 0, timing: "support" as const },
    lift: { fore: 0.04, hind: 0.04 }, fold: { fore: 45, hind: 30 }, follow: { fore: 0.3, hind: 0.3 },
  };
  const phases = { leftFore: 0, rightFore: 0.5, leftHind: 0.85, rightHind: 0.35 };
  for (const [scaling, terrier] of [["froude", 0.5], ["absolute", 1]] as const) {
    const trot = AutoMovieMotionQuadrupedGait.dogTrot({ ...pose, scaling });
    const walk = AutoMovieMotionQuadrupedGait.walk({ ...pose, scaling, phases, rows: AutoMovieMotionQuadrupedGait.WALK.dog });
    // A quarter of the height halves both the speed and the stride time.
    assert.ok(Math.abs(sized(trot, 0.6, 2.69) - 0.57) < 1e-6, scaling);
    assert.ok(Math.abs(sized(trot, 0.15, 2.69 * terrier) - 0.57 * terrier) < 1e-6, scaling);
    assert.ok(Math.abs(sized(walk, 0.6, 0.75) - 1.11) < 1e-6, scaling);
    assert.ok(Math.abs(sized(walk, 0.15, 0.75 * terrier) - 1.11 * terrier) < 1e-6, scaling);
  }
});

test("dog trot carries diagonal contact times into the posed export interval", (): void => {
  const variants: readonly [string, IMovementModel][] = [
    ["pet", dog("dog")],
    ["reference", movementModel(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, id: "dog", location }, 1))],
  ];
  for (const [label, model] of variants) {
    const bound = fitted(0, false, {
      table: AutoMovieMotionQuadrupedGait.dogTrot({
        reference: 0.55,
        scaling: "absolute",
        follow: { fore: 0.3, hind: 0.3 },
        bob: 0,
        nod: { range: 0, timing: "bob" },
        lift: { fore: 0.04, hind: 0.04 },
        fold: { fore: 45, hind: 30 },
      }),
      trajectory: {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: 2.69,
        startSpeed: 2.69,
        endSpeed: 2.69,
      },
    }, model);
    if (!bound.success) assert.fail(`${label}: ${JSON.stringify(bound.errors)}`);
    const [steps, move] = bound.value;
    assert.ok(steps?.type === "leggedFootfalls" && move?.type === "leggedMove", label);
    if (!steps.value.success) assert.fail(`${label}: ${JSON.stringify(steps.value.errors)}`);
    if (!move.value.success) assert.fail(`${label}: ${JSON.stringify(move.value.errors)}`);
    const { strides, stances } = steps.value.value;
    assert.equal(strides[0]?.gait, "trot", label);
    if (label === "pet") {
      assert.ok(Math.abs(strides[0]!.end - strides[0]!.start - 0.57) < 1e-9);
      const fore = stances.find((stance) => stance.effector === "leftFore");
      const hind = stances.find((stance) => stance.effector === "rightHind");
      assert.ok(fore && hind);
      assert.equal(fore.start, hind.start);
      assert.ok(Math.abs(fore.end - fore.start - 0.23) < 1e-9);
      assert.ok(Math.abs(hind.end - hind.start - 0.21) < 1e-9);
    }
    assert.deepEqual(move.value.value.footfalls.stances, stances);
    const plan = move.value.value.plan;
    assert.notDeepEqual(plan.pose(0).links, plan.pose(0.4).links, label);
    plan.pose(0.23);
    for (const stance of stances)
      if (stance.end <= 0.4) plan.pose(stance.end);
    // The six-metre profile ends just after the right forepaw releases.
    const finish = 6 / 2.69;
    const final = plan.pose(finish);
    assert.ok(Math.abs(final.root.position.z - 6) < 1e-9, label);
    plan.pose(3 * 0.57 + 0.57 / 2 + 0.23);
    assert.deepEqual(plan.pose(finish), final, label);
  }
});
