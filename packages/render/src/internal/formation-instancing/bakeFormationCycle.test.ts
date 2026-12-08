import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieRenderFormationCycle,
  AutoMovieRenderSceneLayout,
} from "../../index";

import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";

/**
 * `bakeFormationCycle` bakes a model's pose takes into part-matrix tables.
 *
 * Scenarios:
 *
 * 1. Four rest poses of a one-part skinned model bake to a cycle of 4 samples and
 *    one part with one take, `walk`, and a 3 by 4 matrix per part and sample;
 *    every matrix is the identity, since the part stays at rest.
 * 2. A model without a skeleton and a bake with no take at all bake nothing.
 *
 */
test("bakes a model's gaits into a formation cycle", (): void => {
  const model = createSkinnedTubeModel();
  const built = AutoMovieRenderSceneLayout.buildModel(model);
  built.object.updateMatrixWorld(true);
  const parts = collectSceneMeshes(built.object);
  const rest = { skeleton: "tube-rig", root: null, joints: [] };
  const cycle = AutoMovieRenderFormationCycle.bakeFormationCycle({
    model,
    built,
    parts,
    takes: [
      { gait: "walk", periodSeconds: 1, poses: [rest, rest, rest, rest] },
    ],
  });
  assert.deepEqual(cycle === null
      ? null
      : [cycle.samples, cycle.names.length, [...cycle.takes.keys()]],
    [4, parts.length, ["walk"]],
  );
  const matrices = cycle?.takes.get("walk")?.matrices;
  assert.deepEqual(matrices?.length, parts.length * 3 * 4 * 4);
  assert.ok(matrices !== undefined &&
      Array.from({ length: 4 }, (_: unknown, sample: number): boolean =>
        [0, 1, 2].every((row: number): boolean =>
          [0, 1, 2, 3].every((column: number): boolean => {
            const expected: number = row === column ? 1 : 0;
            return (
              Math.abs(matrices[(row * 4 + sample) * 4 + column]! - expected) <
              MATRIX_TOLERANCE
            );
          }),
        ),
      ).every((held: boolean): boolean => held),
  );
  assert.deepEqual(AutoMovieRenderFormationCycle.bakeFormationCycle({
      model: { ...model, skeleton: null },
      built,
      parts,
      takes: [{ gait: "walk", periodSeconds: 1, poses: [rest] }],
    }),
    null,
  );
  assert.deepEqual(AutoMovieRenderFormationCycle.bakeFormationCycle({
      model,
      built,
      parts,
      takes: [],
    }),
    null,
  );
});

/** Tolerance of the baked rest matrices. */
const MATRIX_TOLERANCE: number = 1e-5;
