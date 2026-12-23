import type { AutoMovieVector3Tuple } from "@automovie/interface";
import {
  AutoMovieRecoveryPhotoCalibration as Calibration,
  AutoMovieRecoveryHumanPhoto as Photo,
} from "@automovie/recovery";
import assert from "node:assert/strict";
import * as THREE from "three";

/**
 * A held-out virtual camera sees through the surface to the bind markers.
 * This checks regenerated geometry and the camera chart, not RGB landmark
 * visibility or the semantic accuracy of a pose detector.
 */
export function checkObliqueProjection(
  original: number[],
  restored: number[],
): void {
  const camera = new THREE.PerspectiveCamera(
    2 * Math.atan(0.5) * 180 / Math.PI,
    1,
    0.1,
    20,
  );
  camera.position.set(3, 1, 4);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld(true);
  const visible = new Map<string, Photo.IVisibleSite>();
  const posed = new Map<string, AutoMovieVector3Tuple>();
  for (let i: number = 0; i < original.length; i += 3) {
    const id: string = String(i / 3);
    const p: THREE.Vector3 = new THREE.Vector3().fromArray(original, i).project(
      camera,
    );
    assert.ok(-1 <= p.z && p.z <= 1);
    visible.set(id, {
      pixel: [512 * (p.x + 1) - 0.5, 512 * (1 - p.y) - 0.5],
      confidence: null,
    });
    posed.set(id, [restored[i]!, restored[i + 1]!, restored[i + 2]!]);
  }
  // Right, down, forward rows at the 3:4:5 camera, translated by -R C.
  const view: Photo.IProjectionView = {
    width: 1024,
    height: 1024,
    visible,
    pose: {
      rotation: [0.8, 0, -0.6, 0, -1, 0, -0.6, 0, -0.8],
      translation: [0, 1, 5],
    },
    camera: {
      type: "pinhole",
      calibration: "supplied-intrinsics",
      distortion: "caller-corrected",
      focalPx: [1024, 1024],
      principalPointPx: [511.5, 511.5],
      skewPx: 0,
      uncertaintyPx: 0,
    },
  };
  const score = Photo.project(view, { visible: posed });
  if (!score.success) assert.fail(JSON.stringify(score.errors));
  assert.equal(score.value.sites.size, visible.size);
  // The identity round trip preserves doubles. Allow 1e-9 px for two
  // independent matrix constructions and homogeneous divides.
  assert.ok(score.value.rmsPx !== null && score.value.rmsPx < 1e-9);
  for (const site of score.value.sites.values()) assert.ok(site.errorPx < 1e-9);

  // Use the supplied rotation and two scene markers to fit translation,
  // one metre apart vertically. Neither uses a reconstructed joint. The
  // 5 m depth gives a vertical separation of 1024 / 5 corrected pixels.
  const marker = new THREE.Vector3(0.5, 1, 0).project(camera);
  const trial: Calibration.ILocation = {
    view, rotation: view.pose.rotation,
    siteUnitM: 1,
    distances: [{ source: "marker post", between: [[0, 0, 0], [0, 1, 0]], distanceM: 1, uncertaintyM: 0, revision: "fixture" }],
    validation: [{ site: [0.5, 1, 0], pixel: [512 * (1 + marker.x) - 0.5, 512 * (1 - marker.y) - 0.5] }],
    anchors: [
      { site: [0, 0, 0], pixel: [511.5, 716.3] },
      { site: [0, 1, 0], pixel: [511.5, 511.5] },
    ],
    // Two normalized rays have ratio about 0.099. Keep one decimal order
    // of margin above the conditioning floor on this exact synthetic rig.
    minimumRatio: 0.01, tolerancePx: 1e-9, budget: { maxSingularSweeps: 32 },
  };
  // A different yaw leaves both vertical anchors unchanged. Only the
  // third marker distinguishes the two camera hypotheses.
  const wrong = Calibration.locate({
    ...trial,
    rotation: [1, 0, 0, 0, -1, 0, 0, 0, -1],
  });
  assert.ok(!wrong.success && wrong.errors[0]!.path === "$input.validation[0]");
  const fitted = Calibration.locate(trial);
  if (!fitted.success) assert.fail(JSON.stringify(fitted.errors));
  const independent = Photo.project(
    { ...view, pose: fitted.value.pose },
    { visible: posed },
  );
  if (!independent.success) assert.fail(JSON.stringify(independent.errors));
  for (const site of independent.value.sites.values())
    assert.ok(site.errorPx < 1e-9);
}
