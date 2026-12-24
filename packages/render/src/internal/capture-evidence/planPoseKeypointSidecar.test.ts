import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProductionReader } from "@automovie/interface";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";

import { planPoseKeypointSidecar } from "./planPoseKeypointSidecar";

describe("planPoseKeypointSidecar", (): void => {
  test("labels each output frame with the beat of the shot it shows", (): void => {
    const production: IAutoMovieProductionReader = createTestProduction([
      { shot: "shot:a", duration: 1 },
      { shot: "shot:b", duration: 1 },
    ], 4);
    const sidecar = planPoseKeypointSidecar({ production });
    assert.deepEqual([sidecar.target, sidecar.fps, sidecar.frameCount], ["seq", 4, 8]);
    assert.deepEqual(
      sidecar.frames.map((frame) => [frame.frame, frame.beat, frame.actors]),
      [0, 1, 2, 3, 4, 5, 6, 7].map((index: number) => [index, index < 4 ? "a" : "b", []]),
    );
  });

  test("samples each pictured frame exactly once across repeated plays", (): void => {
    const production: IAutoMovieProductionReader = createTestProduction(
      ["shot:a", "shot:b", "shot:a"].map((shot) => ({ shot, duration: 1 })), 4,
    );
    const sidecar = planPoseKeypointSidecar({ production });
    assert.equal(sidecar.frameCount, 12);
    assert.deepEqual(sidecar.frames.map(({ frame, beat }) => [frame, beat]),
      Array.from({ length: 12 }, (_, index) => [index, index >= 4 && index < 8 ? "b" : "a"]));
  });

  test("projects the links of every body that a staged play shows", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(createTestProduction([
      { shot: "shot:a", duration: 1 }, { shot: "shot:b", duration: 1 },
    ], 4), { "play-1": { bodies: ["cart", "horse", "dog"], gone: ["horse"] } });
    const { frames } = planPoseKeypointSidecar({ production });
    assert.deepEqual(frames.map(({ actors }) => actors.map(({ node, keypoints }) => [node, keypoints.map(({ joint }) => joint)])), [
      [], [], [], [], ...Array.from({ length: 4 }, () => [["cart", ["cart"]], ["dog", ["dog"]]]),
    ]);
    // The camera looks along -z, so x = 0 is the middle and the body goes to the right.
    const [first, second] = [frames[4]!, frames[5]!].map(({ actors }) => actors[0]!.keypoints[0]!.x);
    assert.ok(Math.abs(first! - 0.5) < 1e-9 && second! > first!);
  });

  test("refuses a rate that yields no frames", (): void => {
    assert.throws(() => createTestProduction([{ shot: "shot:a", duration: 1 }], 0), /rate|clock/i);
  });
});
