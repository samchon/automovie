import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { createWindBendDeformation } from "./createWindBendDeformation";

describe("createWindBendDeformation", (): void => {
  test("sums every gust of the wind, in a program for that number", (): void => {
    const programs: string[] = [1, 40].map((count: number): string => {
      const made: IPlacedDeformation = createWindBendDeformation({
        uniforms: {
          automovieBendMean: { value: new THREE.Vector3(3, 0, 0) },
          automovieBendDirection: { value: new THREE.Vector3(1, 0, 0) },
          automovieBendShear: { value: new THREE.Vector2(1, 0) },
          automovieBendSlope: { value: 0.01 },
          automovieBendLength: { value: 0.04 },
          automovieBendGusts: {
            value: Array.from({ length: count }, (): THREE.Vector3 => new THREE.Vector3(0.1, 1, 0)),
          },
        },
      });
      const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
      made.install(material);
      const { vertexShader } = compileMaterialShaderSource(material);
      assert.ok(vertexShader.includes(`uniform vec3 automovieBendGusts[${count}];`));
      assert.ok(vertexShader.includes(`i < ${count};`));
      return material.customProgramCacheKey();
    });
    assert.notEqual(programs[0], programs[1]);
  });
});
