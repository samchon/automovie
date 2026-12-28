import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProductionReader } from "@automovie/interface";
import { compileTestProduction } from "../test/engine/compileTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";

import { planPoseKeypointSidecar } from "./planPoseKeypointSidecar";

describe("planPoseKeypointSidecar", (): void => {
  test("labels each output frame with the beats of the shots it shows", (): void => {
    const production: IAutoMovieProductionReader = compileTestProduction([
      { shot: "shot:a", duration: 1 },
      { shot: "shot:b", duration: 1 },
    ], 4);
    const sidecar = planPoseKeypointSidecar({ production });
    assert.deepEqual([sidecar.target, sidecar.fps, sidecar.frameCount], ["seq", 4, 8]);
    assert.deepEqual(
      sidecar.frames.map(({ frame, plays }) => [frame, plays.map(({ beat, weight, actors }) => [beat, weight, actors.map(({ node }) => node)])]),
      [0, 1, 2, 3, 4, 5, 6, 7].map((index: number) => [index, [[index < 4 ? "a" : "b", 1, ["ball"]]]]),
    );
  });

  test("samples each pictured frame exactly once across repeated plays", (): void => {
    const production: IAutoMovieProductionReader = compileTestProduction(
      ["shot:a", "shot:b", "shot:a"].map((shot) => ({ shot, duration: 1 })), 4,
    );
    const calls: number[] = [];
    const frame: IAutoMovieProductionReader["frame"] = (index) => {
      calls.push(index);
      return production.frame(index);
    };
    const sidecar = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
    });
    assert.deepEqual(calls, Array.from({ length: 12 }, (_, index) => index));
    assert.equal(sidecar.frameCount, 12);
    assert.deepEqual(sidecar.frames.map(({ frame, plays }) => [frame, plays[0]!.beat]),
      Array.from({ length: 12 }, (_, index) => [index, index >= 4 && index < 8 ? "b" : "a"]));
  });

  test("projects the links of every body that a staged play shows", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(compileTestProduction([
      { shot: "shot:a", duration: 1 }, { shot: "shot:b", duration: 1 },
    ], 4), { "play-1": { bodies: ["cart", "horse", "dog"], gone: ["horse"] } });
    const { frames } = planPoseKeypointSidecar({ production });
    assert.deepEqual(frames.map(({ plays }) => plays[0]!.actors.map(({ node, keypoints }) => [node, keypoints.map(({ joint }) => joint)])), [
      ...Array.from({ length: 4 }, () => [["ball", ["ball"]]]),
      ...Array.from({ length: 4 }, () => [["cart", ["cart"]], ["dog", ["dog"]]]),
    ]);
    // The camera looks along -z, so x = 0 is the middle and the body goes to the right.
    const [first, second] = [frames[4]!, frames[5]!].map(({ plays }) => plays[0]!.actors[0]!.keypoints[0]!.x);
    assert.ok(Math.abs(first! - 0.5) < 1e-9 && second! > first!);
  });

  test("tells a frame without a picture, and writes the others", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(
      compileTestProduction([{ shot: "shot:a", duration: 1 }], 4), { "play-0": { bodies: ["crane"] } },
    );
    const frame: IAutoMovieProductionReader["frame"] = (index) => index === 3
      ? { success: false, value: null, errors: [
          { kind: "range", path: "$", segments: [], sources: [], value: index, expected: "", reason: "No picture.", fix: "" },
        ] } as object as ReturnType<IAutoMovieProductionReader["frame"]>
      : production.frame(index);
    const { frames, misses } = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
    });
    assert.deepEqual(frames.map(({ plays }) => plays.flatMap(({ actors }) => actors.map(({ node }) => node))), [["crane"], ["crane"], ["crane"], []]);
    assert.deepEqual(misses.map(({ node, first, last, reason }) => [node, first, last, reason]), [[null, 3, 3, "No picture."]]);
  });

  test("preserves frame warnings and clipped-crop keypoint warnings in misses while retaining valid actors", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(
      compileTestProduction([{ shot: "shot:a", duration: 1 }], 4),
      { "play-0": { bodies: ["crane"] } },
    );
    const frame: IAutoMovieProductionReader["frame"] = (index) => {
      const base = production.frame(index);
      if (!base.success || index !== 1) return base;
      return {
        ...base,
        warnings: [
          {
            producer: "film.focus",
            domain: "compiler",
            kind: "optics",
            severity: "warning",
            path: "focus",
            segments: ["focus"],
            sources: [],
            iterations: [],
            value: -1,
            expected: "Positive focus depth",
            reason: "Focus warning on frame 1.",
            fix: "Adjust focus.",
          },
        ],
      };
    };
    // Oversized crop reaching past the gate triggers a clipped-crop warning while still projecting keypoints.
    const { frames, misses } = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
      crop: { left: -0.2, top: 0, right: 1.0, bottom: 1.0 },
    });
    assert.equal(frames.length, 4);
    assert.ok(frames.every(({ plays }) => plays[0]!.actors.length === 1));
    assert.ok(misses.some(({ node, first, last, reason }) => node === null && first === 1 && last === 1 && reason === "Focus warning on frame 1."));
    assert.ok(misses.some(({ node }) => node === "crane"));
  });
});
