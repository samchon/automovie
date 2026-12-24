import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderFormation } from "../../scene/formation/AutoMovieRenderFormation";
import type { IAutoMovieRenderFormationViewerObject } from "../../scene/formation/IAutoMovieRenderFormationViewerObject";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { readDrawnRanges } from "../camera-inspection/readDrawnRanges";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import { pickInspection } from "./pickInspection";
import { visitInstancePickSurfaces } from "./visitInstancePickSurfaces";

function withBatch(
  check: (scene: THREE.Scene, camera: THREE.PerspectiveCamera, mesh: THREE.InstancedMesh) => void,
): void {
  const runtime: IAutoMovieRenderFormationViewerObject =
    AutoMovieRenderFormation.buildInstancedFormation(createFormationShadowInputs(1, false));
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(runtime.object);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 10;
  try {
    runtime.update(camera, 720, 0);
    const mesh: THREE.Object3D | undefined = runtime.object.children[0];
    assert.ok(mesh instanceof THREE.InstancedMesh);
    check(scene, camera, mesh);
  } finally {
    runtime.dispose();
  }
}

test("frame placement follows the instance reader while finite budgets keep batches skipped", (): void => {
  withBatch((scene, camera, mesh): void => {
    const get: typeof mesh.getMatrixAt = mesh.getMatrixAt.bind(mesh);
    mesh.getMatrixAt = (index: number, target: THREE.Matrix4): THREE.Matrix4 => {
      get(index, target);
      return target.setPosition(3, 0, 0);
    };
    const point: { u: number; v: number } = { u: 0.5, v: 0.5 };
    assert.deepEqual(pickInspection({ scene, camera, point }).hits, []);
    camera.position.x = 3;
    camera.updateMatrixWorld();
    const pick: ReturnType<typeof pickInspection> = pickInspection({ scene, camera, point });
    assert.deepEqual(pick.skipped, []);
    assert.deepEqual(pick.hits.map(({ point }) => point.x), [3, 3, 3]);
    assert.deepEqual(
      pick.hits.map(({ path, attributes }) => [
        path.includes(`/slot/${attributes.find(({ id }) => id === "instance")?.value}/`),
      ]),
      [[true], [true], [true]],
    );
    for (const triangleBudget of [0, Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER]) {
      const result: ReturnType<typeof AutoMovieRenderInspection.prepareRayQuery> =
        AutoMovieRenderInspection.prepareRayQuery({ scene, camera, triangleBudget, opaqueOnly: false });
      assert.ok(result.success);
      assert.equal(result.value.triangles, 0);
      assert.deepEqual(result.value.skipped, ["formation:shadow-unit/" + mesh.name]);
    }
  });
});

test("a regrouped, reindexed, reparented or replaced source cannot inherit the old part label", (): void => {
  withBatch((scene, camera, mesh): void => {
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const index: THREE.BufferAttribute | null = geometry.index;
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute("position");
    function refused(): void {
      assert.equal(visitInstancePickSurfaces(
        scene, mesh, readDrawnRanges(mesh), (): boolean => true,
        (): never => assert.fail("an invalid source reached the hit visitor"), new Map(),
      ), "stale");
      const pick: ReturnType<typeof pickInspection> =
        pickInspection({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.deepEqual(pick.hits, []);
      assert.equal(pick.skipped.length, 1);
    }
    geometry.groups.reverse();
    refused();
    geometry.groups.reverse();
    geometry.setIndex(index === null ? [0, 1, 2] : index.clone());
    refused();
    geometry.setIndex(index);
    geometry.setAttribute("position", position.clone());
    refused();
    geometry.setAttribute("position", position);
    const root: THREE.Object3D = mesh.parent!;
    scene.add(mesh);
    refused();
    root.add(mesh);
    assert.equal(pickInspection({ scene, camera, point: { u: 0.5, v: 0.5 } }).hits.length, 3);
    // In-place edits can precede needsUpdate and leave Three's box behind.
    for (let i: number = 0; i < position.count; ++i)
      position.setX(i, position.getX(i) + 3);
    camera.position.x = 3;
    camera.updateMatrixWorld();
    refused();
    position.needsUpdate = true;
    geometry.computeBoundingBox();
    refused();
  });
});
