import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { repeatHumanPhases } from "./repeatHumanPhases";

let context: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

test("numbers each repeat's phases and keys each arrival and the end of its hold", () => {
  const { phases, keys } = repeatHumanPhases(context, {
    enter: { name: "settle", length: 0.5 },
    first: 0,
    steps: [{ leave: "lift", arrive: "top", seconds: 1, key: 1, hold: 0.25 }],
    count: 2,
    end: "done",
    last: 9,
  });
  // settle 0.5 s, lift1 1 s, top1 0.25 s, lift2 1 s, top2 0.25 s, done.
  assert.deepEqual(
    ["settle", "lift1", "top1", "lift2", "top2", "done"].map(phases.time),
    [0, 0.5, 1.5, 1.75, 2.75, 3],
  );
  // The last value falls at the end, where the final hold's key already is,
  // so it adds no second key at that instant.
  assert.deepEqual(keys, [
    { time: "lift1", value: 0 },
    { time: "top1", value: 1 },
    { time: "lift2", value: 1 },
    { time: "top2", value: 1 },
    { time: "done", value: 1 },
  ]);
});

test("settles after the return when the end is a phase, so a stepped return ends bearing", () => {
  const { phases, keys } = repeatHumanPhases(context, {
    enter: { name: "in", length: 0.5 },
    steps: [{ leave: "down", arrive: "low", seconds: 1, key: 1 }],
    count: 1,
    release: { name: "release", length: 0.5 },
    end: { name: "relax", length: 0.4, still: true },
    last: 0,
  });
  // in 0.5 s, down1 1 s, low1 instantaneous, release 0.5 s, then the settle:
  // relax opens as the release ends and the sequence closes 0.4 s later.
  assert.deepEqual(
    ["in", "down1", "low1", "release", "relax"].map(phases.time),
    [0, 0.5, 1.5, 1.5, 2],
  );
  assert.equal(phases.end, 2.4);
  assert.deepEqual(keys, [
    { time: "low1", value: 1 },
    { time: "relax", value: 0 },
  ]);
});

test("holds an instantaneous step for the repeat's hold", () => {
  const { phases, keys } = repeatHumanPhases(context, {
    enter: { name: "in", length: 1 },
    steps: [{ leave: "tap", arrive: "rest", seconds: 0, key: "x" }],
    count: 1,
    hold: 0.5,
    end: "out",
  });
  assert.deepEqual(["tap1", "rest1", "out"].map(phases.time), [1, 1, 1.5]);
  assert.deepEqual(keys, [
    { time: "rest1", value: "x" },
    { time: "out", value: "x" },
  ]);
});

test("refuses a count that is not whole and a negative hold", () => {
  const spec = {
    enter: { name: "in", length: 1 },
    steps: [{ leave: "tap", arrive: "rest", seconds: 0.5, key: 0 }] as const,
    end: "out",
  };
  assert.throws(
    (): unknown => repeatHumanPhases(context, { ...spec, count: 1.5 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "count",
  );
  assert.throws(
    (): unknown => repeatHumanPhases(context, { ...spec, count: 1, hold: -0.5 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "hold",
  );
});
