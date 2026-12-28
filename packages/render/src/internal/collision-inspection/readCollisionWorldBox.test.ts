import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readCollisionWorldBox } from "./readCollisionWorldBox";

test("holds a turned box by the extents of its corners in the world", (): void => {
  const box = readCollisionWorldBox(
    new THREE.Box3(new THREE.Vector3(-2, -0.25, -0.5), new THREE.Vector3(2, 0.25, 0.5)),
    new THREE.Matrix4().makeRotationZ(Math.PI / 4).setPosition(0, 1.5, 0),
  );
  // Half of the length and of the breadth, each at 45 degrees to both axes.
  const reach: number = 2.25 / Math.SQRT2;
  for (const [actual, expected] of [
    [box.min.x, -reach],
    [box.max.x, reach],
    [box.min.y, 1.5 - reach],
    [box.max.y, 1.5 + reach],
    [box.min.z, -0.5],
    [box.max.z, 0.5],
  ] as const)
    assert.ok(nclose(actual, expected, 1e-12), `${actual} is not ${expected}`);
});
