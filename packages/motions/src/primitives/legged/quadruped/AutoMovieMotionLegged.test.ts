import { AutoMovieCoreEntity, AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  type AutoMovieArchetype,
  AutoMovieArchetypeCamel,
  AutoMovieArchetypeCat,
  AutoMovieArchetypeDog,
} from "@automovie/archetypes";

import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionLegged,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionFactory } from "../../../compiler/AutoMovieMotionFactory";
import { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

type Kind = "dog" | "cat" | "camel";

function animal(kind: Kind): AutoMovieArchetype<string, string> {
  if (kind === "dog")
    return requireArchetypeFixture(AutoMovieArchetypeDog.create(AutoMovieArchetypeDog.REFERENCE, 3));
  if (kind === "cat") return requireArchetypeFixture(AutoMovieArchetypeCat.create(undefined, 3));
  return requireArchetypeFixture(AutoMovieArchetypeCamel.create(AutoMovieArchetypeCamel.REFERENCE, 3));
}

/** A straight walk at a measured speed of the kind's table. */
function walking(kind: Kind, tempo: number) {
  const model: AutoMovieArchetype<string, string> = animal(kind);
  const entity = AutoMovieCoreEntity.fromModel(model) as IAutoMovieEntity<AutoMovieQuadrupedLink>;
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    links: {},
    travels: {},
  });
  const table = AutoMovieMotionQuadrupedGait.TABLES[kind];
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 6 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  const timing: IAutoMovieMotionLegged.IProps = {
    table,
    body: {
      withers: model.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur.position.y,
      mass: model.properties.mass,
      tempo,
    },
    trajectory: route.value,
  };
  return { entity, timing };
}

/** The footfalls the compiler plans for that walk. */
function footfalls(kind: Kind, tempo: number): IAutoMovieMotionLegged.IPlanResult {
  const scope = AutoMovieMotionFactory.scope("walk", { walk: "leggedTiming" });
  const timing = scope.solve("timing", { type: "leggedTiming", timing: "walk" });
  const steps = scope.solve("steps", { type: "leggedFootfalls", timing });
  const compiled = AutoMovieMotionCompiler.compile({ roots: [scope.define(steps)] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const bound = compiled.value.bind([{
    type: "leggedTiming",
    name: "walk",
    generation: 1,
    value: walking(kind, tempo).timing,
  }]);
  if (!bound.success) assert.fail(bound.errors[0]!.reason);
  const output: IAutoMovieMotionOutput | undefined = bound.value[0];
  assert.ok(output?.type === "leggedFootfalls");
  return output.value;
}

/** The walk's pose one second in, fitted to the dog by the compiler. */
function fittedPose(tempo: number): IAutoMovieMotionPose<string> {
  const { entity, timing } = walking("dog", tempo);
  const scope = AutoMovieMotionFactory.scope("walk", { walk: "leggedTiming", dog: "leggedSupport" });
  const clock = scope.solve("timing", { type: "leggedTiming", timing: "walk" });
  const move = scope.solve("move", { type: "leggedMove", timing: clock, support: "dog" });
  const compiled = AutoMovieMotionCompiler.compile({ roots: [scope.define(move)] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  const bound = compiled.value.bind([
    { type: "leggedTiming", name: "walk", generation: 1, value: timing },
    { type: "leggedSupport", name: "dog", generation: 1, value: { entity } },
  ]);
  if (!bound.success) assert.fail(bound.errors[0]!.reason);
  const output: IAutoMovieMotionOutput | undefined = bound.value[0];
  assert.ok(output?.type === "leggedMove");
  if (!output.value.success) assert.fail(output.value.errors[0]!.reason);
  return output.value.value.plan.pose(1);
}

/** Seconds of the walk stride the plan opens with. */
function strideTime(kind: Kind, tempo: number): number {
  const planned: IAutoMovieMotionLegged.IPlanResult = footfalls(kind, tempo);
  if (!planned.success) assert.fail(planned.errors[0]!.reason);
  const stride: IAutoMovieMotionLegged.IStride = planned.value.strides[0]!;
  assert.equal(stride.gait, "walk");
  return stride.end - stride.start;
}

test("a tempo outside -1 to 1 is refused at the body's tempo", (): void => {
  for (const kind of ["dog", "cat", "camel"] as const) {
    const refused: IAutoMovieMotionLegged.IPlanResult = footfalls(kind, 10);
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
    const { entity, timing } = walking("dog", tempo);
    return playMovementRig(AutoMovieMotionLegged.move({ ...timing, entity })).pose(1);
  };
  assert.notDeepEqual(pose(1).links, pose(0).links);
});

test("a camel's walk, with no measured spread, keeps its stride time at any tempo", (): void => {
  const usual: number = strideTime("camel", 0);
  assert.equal(strideTime("camel", 1), usual);
  assert.equal(strideTime("camel", -1), usual);
});
