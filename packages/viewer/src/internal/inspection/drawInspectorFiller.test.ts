import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { drawInspectorFiller } from "./drawInspectorFiller";

describe("drawInspectorFiller", (): void => {
  test("draws an empty scene over the gap's linear colour", (): void => {
    const drawn: THREE.Object3D[] = [];
    drawInspectorFiller(
      {
        render: (scene: THREE.Object3D): void => {
          drawn.push(scene);
        },
      },
      { r: 0.25, g: 0.5, b: 1, a: 1, hex: null },
    );
    assert.equal(drawn.length, 1);
    const scene: THREE.Object3D = drawn[0]!;
    assert.ok(scene instanceof THREE.Scene);
    assert.equal(scene.children.length, 0);
    assert.ok(scene.background instanceof THREE.Color);
    assert.deepEqual(scene.background.toArray(), [0.25, 0.5, 1]);
  });
});
