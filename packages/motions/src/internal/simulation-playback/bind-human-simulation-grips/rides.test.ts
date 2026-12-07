import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";

import { rides } from "./rides";

describe("rides", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("holds for the bone itself and every bone below it", () => {
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftUpperArm, "leftUpperArm"), true);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftHand, "leftUpperArm"), true);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftHand, "hips"), true);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.head, "spine"), true);
  });

  test("fails for a bone on another branch or above", () => {
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftHand, "rightUpperArm"), false);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftUpperLeg, "spine"), false);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.hips, "spine"), false);
    assert.equal(rides(body, AutoMovieEngineBoneIndex.leftUpperArm, "leftHand"), false);
  });
});
