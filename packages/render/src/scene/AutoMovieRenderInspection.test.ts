import { AutoMovieRenderInspection } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspection", (): void => {
  test("focuses, counts a frame and selects placed checks through the package entry", (): void => {
    const hero: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    hero.updateMatrixWorld(true);
    assert.deepEqual(
      AutoMovieRenderInspection.focus({ focus: { type: "pattern", pattern: "hero" }, objects: [{ path: "hero", object: hero }], marks: [] }),
      { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } },
    );
    const render = { calls: 0, triangles: 0 };
    const info = { autoReset: true, render, reset: (): void => {} };
    const result = AutoMovieRenderInspection.observeRendererFrame({
      renderer: { info },
      draw: (): string => {
        render.calls += 1;
        render.triangles += 12;
        return "drawn";
      },
    });
    assert.deepEqual([result.output, result.observed.drawCalls, result.observed.triangles], ["drawn", 1, 12]);
    assert.deepEqual(AutoMovieRenderInspection.selectPlacedChecks({ scene: new THREE.Group(), time: { filmTime: 0 }, fps: 24 }), []);
  });
});
