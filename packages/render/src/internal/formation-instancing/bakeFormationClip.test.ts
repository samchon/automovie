import type { IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderFormationClip } from "../../scene/formation/AutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { listCrowdBoneBatches } from "../render-modes/listCrowdBoneBatches";
import { listUndrawnBodies } from "../render-modes/listUndrawnBodies";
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
  const cycle = AutoMovieRenderFormationClip.bakeFormationClip({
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
      assert.ok(Math.abs(value - (row === column ? 1 : 0)) <= (1 / 8388608), `${value} at ${at}`);
    }
  } finally {
    for (const { texture } of cycle.takes.values()) texture.dispose();
  }
});

test("a model without a motion has no cycle", (): void => {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(createSkinnedTubeModel());
  built.object.updateMatrixWorld(true);
  assert.equal(
    AutoMovieRenderFormationClip.bakeFormationClip({ built, parts: collectSceneMeshes(built.object) }),
    null,
  );
});

test("shallow-copied baked formation clips preserve bone guides and undrawn-body classification", (): void => {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(createSkinnedTubeModel());
  built.object.updateMatrixWorld(true);
  const parts: ReturnType<typeof collectSceneMeshes> = collectSceneMeshes(built.object);
  const { staged, motion } = foldStagedTube();
  const still = {
    ...motion,
    shown: staged,
    read: (): IAutoMovieStagedSampleBody => motion.read(0, "right"),
  };
  const cycle = AutoMovieRenderFormationClip.bakeFormationClip({
    built,
    parts,
    samples: 4,
    motions: [{ ...still, name: "stand" }],
  });
  assert.ok(cycle);
  assert.ok((cycle.bones?.length ?? 0) > 0);
  const shallowCopy: IAutoMovieRenderFormationClip = { ...cycle };

  const runFor = (boundClip: IAutoMovieRenderFormationClip): {
    readonly undrawn: readonly string[];
    readonly positions: readonly number[];
  } => {
    const scene: THREE.Scene = new THREE.Scene();
    const group: THREE.Group = new THREE.Group();
    group.name = "crowd";
    const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial(),
      1,
    );
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(1, 0, 2));
    mesh.userData.automovieFormationClip = boundClip;
    group.add(mesh);
    scene.add(group);
    scene.updateMatrixWorld(true);
    const undrawn: string[] = listUndrawnBodies(scene, null);
    const mat: THREE.LineBasicMaterial = new THREE.LineBasicMaterial();
    const batches = listCrowdBoneBatches(scene, mat, new Map([[mesh, true]]));
    assert.equal(batches.length, 1);
    batches[0]!.update();
    const pos = batches[0]!.lines.geometry.getAttribute("position") as THREE.BufferAttribute;
    const count: number = batches[0]!.lines.geometry.drawRange.count;
    assert.ok(count > 0);
    const positions: number[] = Array.from(
      (pos.array as Float32Array).subarray(0, count * 3),
    );
    batches[0]!.lines.geometry.dispose();
    mat.dispose();
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    return { undrawn, positions };
  };

  try {
    const original = runFor(cycle);
    const copied = runFor(shallowCopy);
    assert.deepEqual(copied.undrawn, []);
    assert.deepEqual(copied.undrawn, original.undrawn);
    assert.deepEqual(copied.positions, original.positions);
  } finally {
    for (const { texture } of cycle.takes.values()) texture.dispose();
  }
});
