import { AutoMovieRenderSceneLighting } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSceneLighting", (): void => {
  test("writes a staged light onto its native light through the package entry", (): void => {
    const point: THREE.PointLight = new THREE.PointLight();
    AutoMovieRenderSceneLighting.applyLightState(point, {
      id: "key",
      type: "point",
      range: 12,
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
      transform: {
        translation: { x: 1, y: 2, z: -4 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      intensity: 8,
    });
    assert.deepEqual([...point.position.toArray(), point.intensity, point.distance], [1, 2, -4, 8, 12]);
  });
});
