import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFormationMotion } from "../../scene/formation/IAutoMovieRenderFormationMotion";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { bakeFormationClip } from "./bakeFormationClip";

const { staged, motion } = foldStagedTube();

/** The tube folds once in two seconds, and its root goes `way` metres along x from x = 7, with a hop. */
function hop(way: number, interval = motion.interval): IAutoMovieRenderFormationMotion {
  return {
    ...motion, name: "hop", shown: staged, interval,
    read: (second, side): IAutoMovieStagedSampleBody => {
      const sample: IAutoMovieStagedSampleBody = motion.read(second, side);
      if (sample.type !== "present") return sample;
      const frames: Float64Array = sample.frames.slice();
      const lift: number = AutoMovieGeometryMath.sin((Math.PI * second) / 2);
      for (let link: number = 0; link < frames.length / 7; ++link) {
        frames[7 * link] = frames[7 * link]! + 7 + (way * second) / 2;
        frames[7 * link + 1] = frames[7 * link + 1]! + 0.1 * (lift * lift);
      }
      return { ...sample, frames };
    },
  };
}

function bake(motions: readonly IAutoMovieRenderFormationMotion[]): ReturnType<typeof bakeFormationClip> {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(createSkinnedTubeModel());
  built.object.updateMatrixWorld(true);
  return bakeFormationClip({ built, parts: collectSceneMeshes(built.object), samples: 4, motions });
}

describe("a crowd that repeats a compiled motion", (): void => {
  test("keeps the hop of the body and gives its way to the crowd", (): void => {
    const baked: ReturnType<typeof bakeFormationClip> = bake([hop(3)]);
    assert.ok(baked.success && baked.value);
    const { samples, strideMeters, periodSeconds, matrices } = baked.value.takes.get("hop")!;
    assert.equal(samples, 4);
    assert.equal(periodSeconds, 2);
    assert.ok(Math.abs(strideMeters - 3) < 1e-6);
    // The last number of each row of the first part, at each phase.
    const moved = (row: number): number[] => [0, 1, 2, 3].map((sample): number => matrices[(row * 4 + sample) * 4 + 3]!);
    for (const x of moved(0)) assert.ok(Math.abs(x) < 1e-5, `${x} m along the way`);
    for (const [i, y] of moved(1).entries()) assert.ok(Math.abs(y - [0, 0.05, 0.1, 0.05][i]!) < 1e-5, `${y} m high`);
  });

  test("bakes a motion that does not close and says how far it is from it", (): void => {
    const open: IAutoMovieRenderFormationMotion = hop(3, { start: 0, end: 1 });
    const baked: ReturnType<typeof bakeFormationClip> = bake([open]);
    assert.ok(!baked.success);
    assert.deepEqual(baked.errors.map(({ path }) => path), ["$input.motions[0].interval"]);
    assert.ok(baked.value?.takes.has("hop"));
    // The hop is 0.1 m high where it is cut off.
    assert.ok((baked.errors[0]!.value as number) > 0.005);
  });

  test("bakes a motion that is played once to its end, with its way", (): void => {
    const baked: ReturnType<typeof bakeFormationClip> = bake([{ ...hop(3, { start: 0, end: 1 }), once: true }]);
    assert.ok(baked.success && baked.value);
    const { once, strideMeters, matrices } = baked.value.takes.get("hop")!;
    assert.deepEqual([once, strideMeters], [true, 0]);
    const moved = (row: number): number[] => [0, 1, 2, 3].map((sample): number => matrices[(row * 4 + sample) * 4 + 3]!);
    for (const [i, x] of moved(0).entries()) assert.ok(Math.abs(x - i / 2) < 1e-5, `${x} m along the way`);
    assert.ok(Math.abs(moved(1)[3]! - 0.1) < 1e-5);
    const few: ReturnType<typeof bakeFormationClip> = bake([{ ...hop(0), once: true, samples: 1 }, { ...hop(0), name: "sway" }]);
    assert.ok(!few.success);
    assert.deepEqual([few.errors.map(({ path }) => path), [...few.value!.takes.keys()]], [["$input.motions[0].samples"], ["sway"]]);
  });

  test("names a period without length and a name that is used twice, and bakes the rest", (): void => {
    const baked: ReturnType<typeof bakeFormationClip> = bake([
      { ...hop(1, { start: 1, end: 1 }), name: "still" }, { ...hop(0), name: "sway" },
    ]);
    assert.ok(!baked.success);
    assert.deepEqual(baked.errors.map(({ path }) => path), ["$input.motions[0].interval"]);
    assert.deepEqual([...baked.value!.takes.keys()], ["sway"]);
    assert.equal(bake([hop(1), hop(2)]).value, null);
  });
});
