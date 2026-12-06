import { AutoMovieEngineRenderNode } from "@automovie/engine";
import * as THREE from "three";

import type { IAutoMovieRenderSurfaceGraphicLegibility } from "../../scene/IAutoMovieRenderSurfaceGraphicLegibility";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureSurfaceGraphicLegibility } from "./measureSurfaceGraphicLegibility";

function stage(eyeY: number): [THREE.Scene, THREE.PerspectiveCamera] {
  const scene: THREE.Scene = new THREE.Scene();
  const root: THREE.Group = new THREE.Group();
  root.name = AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName("kiosk", "screen");
  scene.add(root);
  scene.updateMatrixWorld();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 10);
  camera.up.set(0, 0, -1);
  camera.position.set(0, eyeY, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return [scene, camera];
}

describe("measureSurfaceGraphicLegibility", (): void => {
  test("reads a face-on surface as in frame, fully facing and spanning its projected pixels", (): void => {
    const [scene, camera] = stage(2);
    const reading: IAutoMovieRenderSurfaceGraphicLegibility = measureSurfaceGraphicLegibility(scene, camera, "kiosk", "screen", { width: 1, depth: 1 }, { width: 1000, height: 800 });
    // Half-width 0.5 at distance 2 under a 90° field: NDC ±0.25, so 0.5 · 1000 / 2 pixels wide.
    assert.deepEqual([reading.found, reading.inFrame], [true, true]);
    assert.ok(Math.abs(reading.facing - 1) < 1e-12);
    assert.ok(Math.abs(reading.pixels.width - 250) < 1e-9 && Math.abs(reading.pixels.height - 200) < 1e-9);
  });

  test("reads the surface's back as out of frame", (): void => {
    const [scene, camera] = stage(-2);
    const reading: IAutoMovieRenderSurfaceGraphicLegibility = measureSurfaceGraphicLegibility(scene, camera, "kiosk", "screen", { width: 1, depth: 1 }, { width: 1000, height: 800 });
    assert.equal(reading.inFrame, false);
    assert.ok(Math.abs(reading.facing + 1) < 1e-12);
  });

  test("reports an unmounted graphic as not found", (): void => {
    const [scene, camera] = stage(2);
    assert.deepEqual(measureSurfaceGraphicLegibility(scene, camera, "kiosk", "menu", { width: 1, depth: 1 }, { width: 10, height: 10 }), {
      found: false,
      inFrame: false,
      facing: 0,
      pixels: { width: 0, height: 0 },
    });
  });
});
