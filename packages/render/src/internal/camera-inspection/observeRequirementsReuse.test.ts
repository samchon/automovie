import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

test("shares one blocker traversal across placed requirements and skips near-surface raycasting when empty", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const targets: THREE.Mesh[] = [-1.5, 0, 1.5].map((x: number): THREE.Mesh => {
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, 0, -5);
    scene.add(mesh);
    return mesh;
  });
  const scenery: THREE.Group = new THREE.Group();
  let sceneryVisits: number = 0;
  Object.defineProperty(scenery, "visible", {
    get(): boolean {
      ++sceneryVisits;
      return true;
    },
  });
  scene.add(scenery);

  try {
    const result = AutoMovieRenderInspectionCamera.observePlaced({
      sample: {
        scene,
        camera,
        width: 320,
        height: 320,
        mode: "viewer",
        time: { filmTime: 0 },
      },
      targets: targets.map((target: THREE.Mesh, index: number) => ({
        path: `actor-${index}`,
        target,
      })),
      nearSurface: { distance: 1, maxCoverage: 0.5 },
    });

    // One traversal for shared sparse occlusion candidates + one for near-surface
    // snapshot = 2 total (not 3 + 1 = 4 per-target traversals).
    assert.equal(sceneryVisits, 2);
    assert.equal(
      result.coverage.filter((row) => row.check === "camera-occlusion" && row.success).length,
      3,
    );

    // Near-surface check skips the 576-ray unproject grid when no non-subject
    // surface lies within distance (including when only a required subject is near).
    const nearSubject: THREE.Mesh = new THREE.Mesh(geometry, material);
    nearSubject.scale.setScalar(0.4);
    nearSubject.position.set(0, 0, -0.5);
    scene.add(nearSubject);
    scene.updateMatrixWorld(true);
    let inverseReads: number = 0;
    const realInverse: THREE.Matrix4 = camera.projectionMatrixInverse;
    Object.defineProperty(camera, "projectionMatrixInverse", {
      configurable: true,
      get(): THREE.Matrix4 {
        ++inverseReads;
        return realInverse;
      },
    });
    const skipped = AutoMovieRenderInspectionCamera.measureNearSurface({
      scene,
      camera,
      subjects: [nearSubject],
      distance: 1,
      triangleBudget: Number.MAX_SAFE_INTEGER,
    });
    assert.ok(skipped.success && skipped.value !== null);
    assert.equal(skipped.value.rays, 576);
    assert.equal(skipped.value.fraction, 0);
    assert.deepEqual(skipped.value.nodes, []);
    assert.equal(inverseReads, 0);

    // Adding a non-subject surface inside distance runs the full grid and matches.
    const wall: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), material);
    wall.name = "wall";
    wall.position.set(0, 0, -0.6);
    scene.add(wall);
    scene.updateMatrixWorld(true);
    const measured = AutoMovieRenderInspectionCamera.measureNearSurface({
      scene,
      camera,
      subjects: [nearSubject],
      distance: 1,
      triangleBudget: Number.MAX_SAFE_INTEGER,
    });
    assert.ok(measured.success && measured.value !== null);
    assert.equal(measured.value.rays, 576);
    assert.ok(measured.value.fraction > 0 && measured.value.fraction < 1);
    assert.deepEqual(measured.value.nodes.map((node) => node.path), ["wall"]);
    assert.ok(inverseReads > 0);
    wall.geometry.dispose();
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
