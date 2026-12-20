import type { IAutoMoviePhysicalBalance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assessBalance } from "./assessBalance";

const input: IAutoMoviePhysicalBalance.IAssessInput = {
  center: { x: 0, y: 1, z: 0 }, velocity: { x: 2, y: 7, z: 0 }, floor: 0, gravity: 4,
  maximumStep: 1, unavailable: [], margin: 0, pattern: {
    id: "pair", minimumSupports: 1, limbs: ["a", "b"].map((bone, i) => ({
      bone, chain: [bone], offset: { forward: 0, left: i }, phase: i / 2, duty: 1, stride: [],
    })),
  },
  supports: ["a", "b"].map((bone, i) => ({
    bone, position: { x: 2 * i - 1, y: 0, z: 0 },
    points: [-1, 1].map((z) => ({ x: 2 * i - 1, y: 0, z })),
  })),
};

test("a boundary capture is supported until the commanded inset requires a step", () => {
  const edge = assessBalance(input);
  assert.ok(edge.success && edge.value.state === "supported");
  const inside = assessBalance({ ...input, inset: 0.25 });
  assert.ok(inside.success && inside.value.state === "recovery");
  assert.equal(inside.value.step?.bone, "b");
  assert.equal(inside.value.outside, 0);
  assert.ok(Math.abs(inside.value.beyond! - 0.25) < 1e-12);
  const reserved = assessBalance({ ...input, inset: 0.25, unavailable: ["b"] });
  assert.ok(reserved.success && reserved.value.state === "unrecoverable");
});

test("no footprint is inferred from a footfall pattern", () => {
  const result = assessBalance({ ...input, supports: [] });
  assert.ok(result.success && result.value.state === "unrecoverable");
  assert.equal(result.value.outside, Infinity);
});
