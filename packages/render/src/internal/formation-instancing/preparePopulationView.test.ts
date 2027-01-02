import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import type { IPopulationChunk } from "./IPopulationChunk";
import { preparePopulationView } from "./preparePopulationView";
import { showPopulationChunks } from "./showPopulationChunks";

test("measures a group where a member may stand nearest, through either kind of camera", (): void => {
  const lens: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.5, 1000);
  lens.updateMatrixWorld();
  const view = preparePopulationView(lens, 100);
  const centre: THREE.Vector3 = new THREE.Vector3(0, 0, -20);
  // A field of 90 degrees shows 40 m at 20 m, so 2 m are 5 of its 100 pixels.
  assert.ok(Math.abs(view(centre, 1).projectedPixels - 5) < 1e-12);
  assert.ok(Math.abs(view(centre, 1, 10).projectedPixels - 10) < 1e-12);
  // A group around the camera is measured at its near plane.
  assert.ok(Math.abs(view(centre, 1, 30).projectedPixels - 200) < 1e-9);

  const parallel: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.5, 1000);
  parallel.updateMatrixWorld();
  assert.ok(Math.abs(preparePopulationView(parallel, 100)(centre, 1, 10).projectedPixels - 5) < 1e-12);
});

test("projects a chunk centre once for all its batches instead of once per batch", (): void => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.5, 1000);
  camera.updateMatrixWorld();
  let inverseReads: number = 0;
  const originalInverse: THREE.Matrix4 = camera.matrixWorldInverse;
  Object.defineProperty(camera, "matrixWorldInverse", {
    get: (): THREE.Matrix4 => {
      ++inverseReads;
      return originalInverse;
    },
    configurable: true,
  });
  const frustum: THREE.Frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, originalInverse),
  );
  const full = { tier: "full", model: "box", modelDigest: "0", runtimeModel: "box", minimumPixels: 0, deadband: 0 };
  const near = { ...full, tier: "near", minimumPixels: 8 };
  const makeChunk = (x: number, batchCount: number, fixed: number = 0): IPopulationChunk => ({
    center: new THREE.Vector3(x, 0, -20),
    radius: 1,
    restRadius: 1,
    exceptionRadius: 0,
    padding: 0,
    memberScale: 1,
    runtime: {
      index: 0,
      start: 0,
      count: batchCount,
      anonymousCount: batchCount,
      bounds: { min: { x: x - 1, y: -1, z: -21 }, max: { x: x + 1, y: 1, z: -19 } },
      centroid: { x, y: 0, z: -20 },
    },
    batches: Array.from({ length: batchCount }, (_, index) => ({
      count: 1,
      removed: 0,
      ordered: false,
      mirrored: false,
      projectionRadius: 1,
      lod: index < fixed ? [full] : [near, full],
      selected: null,
      tiers: new Map(),
      members: [],
    })),
  });
  const root: THREE.Group = new THREE.Group();
  root.updateMatrixWorld(true);
  const view = preparePopulationView(camera, 100);
  const stats: IAutoMovieRenderPopulationStats = {
    visible: { full: 0, near: 0 },
    culled: 0,
    removed: 0,
    visibleHeroes: 0,
    hidden: 0,
    heroes: 0,
  };
  inverseReads = 0;
  showPopulationChunks(root, [makeChunk(0, 10)], frustum, view, stats);
  assert.equal(inverseReads, 1);
  // Positive control: two shown chunks project twice.
  inverseReads = 0;
  showPopulationChunks(root, [makeChunk(-1, 5), makeChunk(1, 5)], frustum, view, stats);
  assert.equal(inverseReads, 2);

  inverseReads = 0;
  showPopulationChunks(root, [makeChunk(0, 10, 10)], frustum, view, stats);
  assert.equal(inverseReads, 0);
  showPopulationChunks(root, [makeChunk(100, 10)], frustum, view, stats);
  assert.equal(inverseReads, 0);
  assert.equal(stats.culled, 10);

  // The fixed batch comes first. At 19 m the two other diameters span
  // about 5 and 10 pixels, on opposite sides of the 8-pixel threshold.
  const chunk: IPopulationChunk = makeChunk(0, 3, 1);
  const mixed: IPopulationChunk = {
    ...chunk,
    padding: 2,
    batches: chunk.batches.map((batch, index) => index === 2 ? { ...batch, projectionRadius: 2 } : batch),
  };
  const geometry = new THREE.BoxGeometry();
  geometry.computeBoundingSphere();
  const material = new THREE.MeshBasicMaterial();
  try {
    for (const batch of mixed.batches)
      for (const { tier } of batch.lod)
        batch.tiers.set(tier, new THREE.InstancedMesh(geometry, material, 1));
    showPopulationChunks(root, [mixed], frustum, view, stats);
    assert.equal(inverseReads, 1);
    assert.deepEqual(mixed.batches.map((batch) => batch.selected), ["full", "full", "near"]);
    assert.deepEqual(stats.visible, { full: 2, near: 1 });
  } finally {
    for (const batch of mixed.batches)
      for (const mesh of batch.tiers.values()) mesh.dispose();
    geometry.dispose();
    material.dispose();
  }
});

test("honors live zoom on filmOffset perspective and native ortho while preserving custom perspective and ortho matrices without mutation", (): void => {
  const centre: THREE.Vector3 = new THREE.Vector3(0, 0, -20);

  // 1. PerspectiveCamera with native filmOffset (nonzero element 8) followed by live zoom change:
  //    must reflect live zoom without mutating camera.projectionMatrix.
  const offsetCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.5, 1000);
  offsetCam.filmOffset = 6;
  offsetCam.updateProjectionMatrix();
  offsetCam.updateMatrixWorld();
  assert.notEqual(offsetCam.projectionMatrix.elements[8], 0);
  const beforeOffsetProj: readonly number[] = [...offsetCam.projectionMatrix.elements];
  offsetCam.zoom = 0.25;
  const offsetView = preparePopulationView(offsetCam, 100);
  assert.deepEqual([...offsetCam.projectionMatrix.elements], beforeOffsetProj);
  assert.ok(Math.abs(offsetView(centre, 1).projectedPixels - 1.25) < 1e-12);

  // 2. Manual custom perspective matrix: preserved bit-for-bit without mutation.
  const customPersp: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.5, 1000);
  customPersp.projectionMatrix.makePerspective(-0.1, 0.3, 0.25, -0.05, 0.5, 50);
  customPersp.updateMatrixWorld();
  const beforeCustomPersp: readonly number[] = [...customPersp.projectionMatrix.elements];
  const customPerspView = preparePopulationView(customPersp, 100);
  assert.deepEqual([...customPersp.projectionMatrix.elements], beforeCustomPersp);
  assert.deepEqual([...customPerspView.projectionMatrix.elements], beforeCustomPersp);

  // 3. Native OrthographicCamera followed by live zoom change: reflects zoom without mutation.
  const orthoCam: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.5, 1000);
  orthoCam.updateMatrixWorld();
  const beforeOrthoProj: readonly number[] = [...orthoCam.projectionMatrix.elements];
  orthoCam.zoom = 0.5;
  const orthoView = preparePopulationView(orthoCam, 100);
  assert.deepEqual([...orthoCam.projectionMatrix.elements], beforeOrthoProj);
  assert.ok(Math.abs(orthoView(centre, 1).projectedPixels - 2.5) < 1e-12);

  // 4. Manual custom OrthographicCamera (custom offsets at elements 12/13): preserved bit-for-bit.
  const customOrtho: THREE.OrthographicCamera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.5, 1000);
  customOrtho.projectionMatrix.makeOrthographic(-2, 6, 4, -8, 0.5, 1000);
  customOrtho.updateMatrixWorld();
  const beforeCustomOrtho: readonly number[] = [...customOrtho.projectionMatrix.elements];
  const customOrthoView = preparePopulationView(customOrtho, 100);
  assert.deepEqual([...customOrtho.projectionMatrix.elements], beforeCustomOrtho);
  assert.deepEqual([...customOrthoView.projectionMatrix.elements], beforeCustomOrtho);
});
