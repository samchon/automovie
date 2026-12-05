import { AutoMovieRenderSceneMotion } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSceneMotion", (): void => {
  test("writes lights and expressions and reads readiness through the package entry", (): void => {
    const lamp: THREE.PointLight = new THREE.PointLight();
    AutoMovieRenderSceneMotion.applyLightMotion(
      [
        {
          id: "lamp",
          type: "point",
          transform: {
            translation: { x: 1, y: 2, z: 3 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          color: { r: 1, g: 1, b: 1, a: null, hex: null },
          intensity: 7,
          range: 12,
        },
      ],
      [],
      0,
      (): THREE.Light => lamp,
    );
    assert.equal(lamp.intensity, 7);
    const values: Map<string, number> = new Map();
    const model = {
      object: new THREE.Group(),
      bones: new Map(),
      parts: new Map(),
      expressionTargets: [{ setExpressionValue: (name: string, weight: number): void => void values.set(name, weight) }],
    };
    AutoMovieRenderSceneMotion.applyExpression(model, null, { aa: 1 });
    assert.equal(values.get("jawOpen"), 1);
    assert.deepEqual(AutoMovieRenderSceneMotion.expressionChannels(model, ["jawOpen"]), { carried: ["jawOpen"], missing: [] });
  });
});
