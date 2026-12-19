import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";

const hold: IAutoMovieMotionHumanTemplate = AutoMovieMotionCompiler.human<"hold">({
  type: "human",
  timing: {
    type: "sequence",
    props: { phases: [{ name: "hold", length: 1, still: true }] },
  },
  base: { type: "entered", props: {} },
  parts: [],
  policy: {},
});

async function performanceOf(chain: AutoMovieMotionHumanChain) {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return AutoMovieMotionHumanPerformance.prepare({
    seed: "chain-play",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: chain.node,
  });
}

describe("AutoMovieMotionHumanChainCore.play", () => {
  test("play appends a template with its parameters and anchor as the next action", async (): Promise<void> => {
    const chain = AutoMovieMotionHumanChain.subject("a")
      .play({ name: "hold", template: hold, params: {}, anchor: "wait" })
      .play({ name: "hold", template: hold, params: {}, anchor: "again" });
    const result = await performanceOf(chain);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const segments = result.value.segments("a");
    assert.deepEqual(segments.map(({ name, id }) => [name, id]), [
      ["hold", "wait"],
      ["hold", "again"],
    ]);
    assert.ok(nclose(segments[0]!.entryTime, 0));
    assert.ok(nclose(segments[0]!.end - segments[0]!.entryTime, 1));
    assert.ok(nclose(segments[1]!.entryTime, segments[0]!.end));
    assert.ok(nclose(segments[1]!.end - segments[1]!.entryTime, 1));

    const repeated = await performanceOf(chain);
    if (!repeated.success) assert.fail(JSON.stringify(repeated.errors));
    assert.deepEqual(
      repeated.value.segments("a").map(({ name, id, entryTime, end }) => [name, id, entryTime, end]),
      segments.map(({ name, id, entryTime, end }) => [name, id, entryTime, end]),
    );
  });

  test("play refuses a duplicate anchor when the composition is prepared", async (): Promise<void> => {
    const chain = AutoMovieMotionHumanChain.subject("a")
      .play({ name: "hold", template: hold, params: {}, anchor: "same" })
      .play({ name: "hold", template: hold, params: {}, anchor: "same" });
    const result = await performanceOf(chain);
    assert.equal(result.success, false);
    assert.ok(result.errors.some(({ kind, axis, value }) =>
      kind === "parameter" && axis === "anchor" && value === "same"));
  });
});
