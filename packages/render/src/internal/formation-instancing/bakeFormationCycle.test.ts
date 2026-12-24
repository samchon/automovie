import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderFormationCycle } from "../../scene/formation/AutoMovieRenderFormationCycle";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";

/** A body that stays at rest gives the identity for each part, joint and sample, whatever its name. */
test("bakes a matrix for each part, joint and sample of each motion", (): void => {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(createSkinnedTubeModel());
  built.object.updateMatrixWorld(true);
  const parts: ReturnType<typeof collectSceneMeshes> = collectSceneMeshes(built.object);
  const { staged, motion } = foldStagedTube();
  const still = {
    ...motion,
    shown: staged,
    read: (): IAutoMovieStagedSampleBody => motion.read(0, "right"),
  };
  const cycle = AutoMovieRenderFormationCycle.bakeFormationCycle({
    built, parts, samples: 4, motions: [{ ...still, name: "stand" }, { ...still, name: "wait", samples: 9 }],
  });
  assert.ok(cycle);
  try {
    assert.deepEqual(
      [cycle.fallback.samples, [...cycle.takes.keys()], cycle.fallback.motion],
      [4, ["stand", "wait"], "stand"],
    );
    assert.equal(cycle.takes.get("wait")!.matrices.length, cycle.names.length * 3 * 9 * 4);
    // The tube has a skin, whose joints follow the parts.
    assert.ok(cycle.names.length > parts.length, cycle.names.join(" "));
    const { matrices, strideMeters }: typeof cycle.fallback = cycle.fallback;
    assert.equal(strideMeters, 0);
    assert.equal(matrices.length, cycle.names.length * 3 * 4 * 4);
    for (const [at, value] of matrices.entries()) {
      const column: number = at % 4;
      const row: number = Math.floor(at / 16) % 3;
      assert.ok(Math.abs(value - (row === column ? 1 : 0)) <= 2 ** -23, `${value} at ${at}`);
    }
  } finally {
    for (const { texture } of cycle.takes.values()) texture.dispose();
  }
});

test("a model without a motion has no cycle", (): void => {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(createSkinnedTubeModel());
  built.object.updateMatrixWorld(true);
  assert.equal(
    AutoMovieRenderFormationCycle.bakeFormationCycle({ built, parts: collectSceneMeshes(built.object) }),
    null,
  );
});
