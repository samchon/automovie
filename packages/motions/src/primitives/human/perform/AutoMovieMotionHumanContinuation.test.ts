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

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanContinuation.test.ts",
  line: 20,
  column: 3,
};

function sourceTake(): IAutoMovieMotionPerformance {
  return {
    type: "performance",
    id: "original",
    location,
    performers: [humanPerformer(location, "a", [heldPose("first", 1), heldPose("second", 2)])],
  };
}

function replacement() {
  return humanPerformer(location, "a", [heldPose("replacement", 3)]).actions;
}

test("the replacement owns the join while the source retains every earlier frame", () => {
  const compiler = motionSession();
  const joined = compiler.motion.author.branch(sourceTake(), {
    savedSecond: 0.5,
    after: { performer: "a", action: "first" },
    suffix: [{ performer: "a", actions: replacement() }],
  });
  if (!joined.success) assert.fail(JSON.stringify(joined.errors));
  const { source, branch, branchStart } = joined.value;
  assert.equal(branchStart, 1);
  assert.equal(branch.interval.end, 4);
  assert.deepEqual(
    branch.actions.map(({ action, interval }) => [action, interval.start, interval.end]),
    [["first", 0, 1], ["replacement", 1, 4]],
  );
  for (const time of [0, 0.4, 0.9])
    assert.deepEqual(readPerformance(branch, time), readPerformance(source, time));
  assert.equal(source.interval.end, 3);
  assert.deepEqual(
    source.actions.map(({ action, interval }) => [action, interval.start, interval.end]),
    [["first", 0, 1], ["second", 1, 3]],
  );
  assert.ok(!source.read({ filmSecond: 3.5 }).success);
  assert.equal(readPerformance(branch, 3.5).filmSecond, 3.5);
});

test("a missing head, tail, replacement or saved frame refuses and preserves the source", () => {
  const compiler = motionSession();
  const original = compiler.motion.author.prepare(sourceTake());
  if (!original.success) assert.fail(JSON.stringify(original.errors));
  const suffix = replacement();
  for (const [savedSecond, action, actions, field] of [
    [0.5, "absent", suffix, "after"],
    [0.5, "second", suffix, "after"],
    [-0.5, "first", suffix, "savedSecond"],
    [0.5, "first", [], "suffix"],
    [1, "first", suffix, "savedSecond"],
  ] as const) {
    const refused = compiler.motion.author.branch(original.value, {
      savedSecond,
      after: { performer: "a", action },
      suffix: [{ performer: "a", actions }],
    });
    assert.ok(!refused.success, field);
    assert.ok(refused.errors.some((finding) =>
      finding.segments.includes(field) || ("axis" in finding && finding.axis === field),
    ), JSON.stringify(refused.errors));
    assert.ok(refused.value);
    assert.deepEqual(refused.value.actions.map(({ action }) => action), ["first", "second"]);
    assert.deepEqual(readPerformance(refused.value, 2), readPerformance(original.value, 2));
  }
});
