import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  heldPose,
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { placedRig } from "../../../internal/test/motions/placedRig";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.frameBinding.test.ts",
  line: 24,
  column: 12,
};

test("binds a displayed performer in constant work and preserves request order", () => {
  const compiler = motionSession();
  const subjects = Array.from({ length: 16 }, (_, index) => `performer-${index}`);
  let reads: number = 0;
  const performers = subjects.map((id, index): IAutoMovieMotionPerformance.IPerformer => ({
    ...humanPerformer(location, id, [heldPose("stand", 1)], {
      position: { x: index * 2, y: 0, z: 0 },
      rotation: movementRig.ORIGIN.rotation,
    }),
    pose: { type: "clinical", pose: {} },
    get id(): string {
      ++reads;
      return id;
    },
  }));
  const original = compiler.motion.author.prepare({ type: "performance", id: "line", location, performers });
  if (!original.success) assert.fail(JSON.stringify(original.errors));
  const reversed = [...subjects].reverse();
  const requested = [...reversed, reversed[0]!];
  reads = 0;
  const projection = compiler.motion.author.prepare(original.value, {
    performers: requested,
    frames: [{ type: "joint", performer: reversed[0]!, path: ["head"] }],
  });
  if (!projection.success) assert.fail(JSON.stringify(projection.errors));
  assert.ok(reads <= 2 * subjects.length, `${reads} subject reads`);
  const frame = readPerformance(projection.value, 0.5);
  assert.deepEqual(frame.performers.map(({ id }) => id), requested);
  assert.ok(frame.performers[0]!.clinical);
  assert.deepEqual(frame.performers[0]!.frames[0]?.path, ["head"]);
  assert.deepEqual(frame.performers[0], frame.performers.at(-1));
});

test("duplicate prop ids refuse without corrupting the last admitted placement", () => {
  const compiler = motionSession();
  function prop(id: string, x: number): IAutoMovieMotionPerformance.IProp {
    return {
      id, location, points: {},
      frame: { position: { x, y: 0, z: 0 }, rotation: movementRig.ORIGIN.rotation },
    };
  }
  const actor = movementModel(movementRig.door());
  const submitted = compiler.replace([actor.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const source: IAutoMovieMotionPerformance = {
    type: "performance", id: "lookup", location,
    performers: [placedRig(location, "actor", actor, 1)],
    props: [prop("tray", 3), prop("cup", 2)],
  };
  const bound = compiler.motion.author.prepare(source, { performers: [] });
  if (!bound.success) assert.fail(JSON.stringify(bound.errors));
  const duplicate = compiler.motion.author.prepare({
    ...source, props: [prop("tray", 1), prop("cup", 2), prop("tray", 3)],
  });
  assert.ok(!duplicate.success);
  assert.ok(duplicate.errors.some((error) => error.value === "tray"));
  const collision = compiler.motion.author.prepare({ ...source, props: [prop("actor", 0)] });
  assert.ok(!collision.success);
  assert.deepEqual(
    ["cup", "tray", "cup"].map((id) => {
      const prop = bound.value.prop(id, { filmSecond: 0.5 });
      if (!prop.success) assert.fail(JSON.stringify(prop.errors));
      return prop.value.position.x;
    }),
    [2, 3, 2],
  );
  const missing = bound.value.prop("saucer", { filmSecond: 0.5 });
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]?.value, "saucer");
  assert.deepEqual(missing.errors[0]?.feasible, {
    kind: "alternatives",
    values: ["tray", "cup"],
  });
});
