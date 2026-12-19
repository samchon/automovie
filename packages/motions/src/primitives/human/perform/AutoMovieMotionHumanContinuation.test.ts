import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanContinuation,
  AutoMovieMotionHumanEveryday,
} from "../../../index";

let body: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

function stand(name: string, hold: number): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a").play({
    name,
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold, sway: 0 },
  });
}

function input(): IAutoMovieMotionHumanPerformance.IInput {
  return {
    seed: "continuation",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: stand("first", 1).play({
      name: "second",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 2, sway: 0 },
    }).node,
  };
}

describe("AutoMovieMotionHumanContinuation", (): void => {
  test("keeps every source frame before the join and plays the replacement after it", (): void => {
    const sourceInput = input();
    const suffix = stand("replacement", 3).node;
    const joined = AutoMovieMotionHumanContinuation.compile(sourceInput, 0.5, 1, suffix);
    assert.ok(joined.success, joined.success ? undefined : JSON.stringify(joined.errors));
    assert.ok(joined.value !== null);
    const { source, branch, branchStart } = joined.value;
    assert.equal(branchStart, 1);
    assert.equal(branch.end, 4);
    assert.deepEqual(
      branch.schedule.entries.map(({ start, end }) => [start, end]),
      [[0, 1], [1, 4]],
    );
    assert.equal(branch.segments("a")[1]?.name, "replacement");
    for (const t of [0, 0.4, 0.9])
      assert.deepEqual(branch.pose("a")(t), source.pose("a")(t));
    assert.equal(source.end, 3);
    assert.equal(source.segments("a")[1]?.end, 3);
    assert.equal(branch.segments("a")[1]?.end, 4);
    assert.deepEqual(
      source.segments("a").map(({ name }) => name),
      ["first", "second"],
    );
  });

  test("refuses a join without a head, a tail, a replacement or a valid saved second and keeps the source", (): void => {
    const sourceInput = input();
    const suffix = stand("replacement", 3).node;
    const empty = { type: "sequence" as const, parts: [] };
    for (const [sourceTime, retainedParts, replacement, axis] of [
      [0.5, 0, suffix, "retainedParts"],
      [0.5, 2, suffix, "retainedParts"],
      [-0.5, 1, suffix, "sourceTime"],
      [0.5, 1, empty, "suffix"],
      [1, 1, suffix, "sourceTime"],
    ] as const) {
      const refused = AutoMovieMotionHumanContinuation.compile(
        sourceInput,
        sourceTime,
        retainedParts,
        replacement,
      );
      assert.ok(!refused.success, `${axis} refused`);
      assert.equal(readMotionFinding(refused).axis, axis);
      assert.ok(refused.value !== null);
      assert.equal(refused.value.branch, null);
      assert.equal(refused.value.source.segments("a")[0]?.name, "first");
      assert.equal(refused.value.source.segments("a")[1]?.name, "second");
    }
  });
});
