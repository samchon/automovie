import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieRecoveryHumanPhoto as Photo } from "@automovie/recovery";
import assert from "node:assert/strict";
import * as THREE from "three";

/**
 * A held-out virtual camera sees through the surface to the bind markers.
 * This checks regenerated geometry and the camera chart, not RGB landmark
 * visibility or the semantic accuracy of a pose detector.
 */
export function checkObliqueProjection(original: number[], restored: number[]): void {
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(0.5) * 180 / Math.PI, 1, 0.1, 20);
  camera.position.set(3, 1, 4);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld(true);
  const visible = new Map<string, Photo.IVisibleSite>();
  const posed = new Map<string, AutoMovieVector3Tuple>();
  for (let i: number = 0; i < original.length; i += 3) {
    const id: string = String(i / 3);
    const p: THREE.Vector3 = new THREE.Vector3().fromArray(original, i).project(camera);
    assert.ok(-1 <= p.z && p.z <= 1);
    visible.set(id, { pixel: [512 * (p.x + 1) - 0.5, 512 * (1 - p.y) - 0.5], confidence: null });
    posed.set(id, [restored[i]!, restored[i + 1]!, restored[i + 2]!]);
  }
  // Right, down, forward rows at the 3:4:5 camera, translated by -R C.
  const view: Photo.IProjectionView = {
    width: 1024, height: 1024, visible,
    pose: { rotation: [0.8, 0, -0.6, 0, -1, 0, -0.6, 0, -0.8], translation: [0, 1, 5] },
    camera: {
      type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
      focalPx: [1024, 1024], principalPointPx: [511.5, 511.5], skewPx: 0, uncertaintyPx: 0,
    },
  };
  const score = Photo.project(view, { visible: posed });
  if (!score.success) assert.fail(JSON.stringify(score.errors));
  assert.equal(score.value.sites.size, visible.size);
  // The identity round trip preserves doubles. Allow 1e-9 px for two
  // independent matrix constructions and homogeneous divides.
  assert.ok(score.value.rmsPx !== null && score.value.rmsPx < 1e-9);
  for (const site of score.value.sites.values()) assert.ok(site.errorPx < 1e-9);
}
