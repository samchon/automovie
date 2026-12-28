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
  const makeChunk = (x: number, batchCount: number): IPopulationChunk => ({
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
    batches: Array.from({ length: batchCount }, () => ({
      count: 1,
      removed: 0,
      ordered: false,
      mirrored: false,
      projectionRadius: 1,
      lod: [{ tier: "full", model: "box", modelDigest: "0", runtimeModel: "box", minimumPixels: 0, deadband: 0 }],
      selected: null,
      tiers: new Map(),
      members: [],
    })),
  });
  const root: THREE.Group = new THREE.Group();
  root.updateMatrixWorld(true);
  const view = preparePopulationView(camera, 100);
  const stats: IAutoMovieRenderPopulationStats = {
    visible: { full: 0 },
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
});
