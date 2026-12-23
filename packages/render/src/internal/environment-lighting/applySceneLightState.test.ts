import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLight, IAutoMovieLightBase } from "@automovie/interface";
import * as THREE from "three";

import { applySceneLightState } from "./applySceneLightState";

describe("applySceneLightState", (): void => {
  /** Degree-to-radian conversion of 30 degrees, within two ulps of pi/6. */
  const ANGLE_TOLERANCE: number = 2 * Number.EPSILON;

  const base: IAutoMovieLightBase = {
    id: "key",
    color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
    transform: {
      translation: { x: 1, y: 2, z: -4 },
      rotation: { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
      scale: { x: 1, y: 1, z: 1 },
    },
    intensity: 8,
  };

  test("writes the placement, linear colour and intensity of every kind, absolutely", (): void => {
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
    // Wherever an earlier frame left the light, the staged placement returns.
    sun.position.set(9, 9, 9);
    applySceneLightState(sun, { ...base, type: "directional" });
    assert.deepEqual(sun.position.toArray(), [1, 2, -4]);
    assert.deepEqual(sun.quaternion.toArray(), [0.5, -0.5, 0.5, 0.5]);
    assert.deepEqual(sun.color.toArray(), [0.25, 0.5, 0.75]);
    assert.equal(sun.intensity, 8);
  });

  test("maps each kind's own dimensions onto its native light", (): void => {
    const spot: THREE.SpotLight = new THREE.SpotLight();
    applySceneLightState(spot, { ...base, type: "spot", range: 12, coneAngle: 30 });
    assert.equal(spot.distance, 12);
    assert.ok(Math.abs(spot.angle - Math.PI / 6) <= ANGLE_TOLERANCE);

    assert.equal(spot.penumbra, 0);
    applySceneLightState(spot, { ...base, type: "spot", range: 12, coneAngle: 30, innerConeAngle: 20 });
    assert.ok(Math.abs(spot.angle * (1 - spot.penumbra) - Math.PI / 9) <= ANGLE_TOLERANCE);

    // Range 0 is three.js's unbounded falloff, not a fallback.
    const point: THREE.PointLight = new THREE.PointLight();
    point.distance = 10;
    applySceneLightState(point, { ...base, type: "point", range: 0 });
    assert.equal(point.distance, 0);

    const panel: THREE.RectAreaLight = new THREE.RectAreaLight();
    applySceneLightState(panel, { ...base, type: "area", width: 2, height: 0.5 });
    assert.deepEqual([panel.width, panel.height], [2, 0.5]);
  });

  test("writes only the shared fields when the native light is another kind", (): void => {
    const point: THREE.PointLight = new THREE.PointLight();
    point.distance = 10;
    const spot: IAutoMovieLight = { ...base, type: "spot", range: 12, coneAngle: 30 };
    applySceneLightState(point, spot);
    assert.equal(point.distance, 10);
    assert.equal(point.intensity, 8);
  });
});
