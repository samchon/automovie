import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmLayer, IAutoMoviePerformanceReader, IAutoMovieProductionReader } from "@automovie/interface";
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

  test("leaves out a performer without joints and a frame without a picture, and writes the others", (): void => {
    const production: IAutoMovieProductionReader = createTestProduction([{ shot: "shot:a", duration: 1 }], 4);
    const subject = (id: string, joints: readonly string[]): IAutoMoviePerformanceReader.ISubject => ({
      id, motion: {}, frames: joints.map((joint) => ({
        type: "joint", path: [joint], world: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      })),
    }) as object as IAutoMoviePerformanceReader.ISubject;
    const frame: IAutoMovieProductionReader["frame"] = (index) => {
      if (index === 3) return { success: false, value: null, errors: [
        { kind: "range", path: "$", segments: [], sources: [], value: index, expected: "", reason: "No picture.", fix: "" },
      ] } as object as ReturnType<IAutoMovieProductionReader["frame"]>;
      const read: ReturnType<IAutoMovieProductionReader["frame"]> = production.frame(index);
      if (!read.success || read.value.picture.type !== "play") return read;
      const picture: IAutoMovieFilmLayer = read.value.picture;
      const performers: readonly IAutoMoviePerformanceReader.ISubject[] = [subject("stone", index === 1 ? ["top"] : []), subject("crane", ["boom"])];
      return { success: true, value: { ...read.value, picture: {
        ...picture, view: { ...picture.view, performance: { ...picture.view.performance, performers } },
      } } };
    };
    const { frames, misses } = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
    });
    assert.deepEqual(frames.map(({ actors }) => actors.map(({ node }) => node)), [["crane"], ["stone", "crane"], ["crane"], []]);
    assert.deepEqual(misses.map(({ node, first, last }) => [node, first, last]), [["stone", 0, 0], ["stone", 2, 2], [null, 3, 3]]);
    assert.equal(misses[2]!.reason, "No picture.");
  });

  test("refuses a rate that yields no frames", (): void => {
    assert.throws(() => createTestProduction([{ shot: "shot:a", duration: 1 }], 0), /rate|clock/i);
  });
});
