import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readCollisionRoundingBound } from "./readCollisionRoundingBound";

const UNIT: THREE.Box3 = new THREE.Box3(
  new THREE.Vector3(-1, -1, -1),
  new THREE.Vector3(1, 1, 1),
);

test("the bound covers the measured error of drawn coordinates", (): void => {
  const world: THREE.Matrix4 = new THREE.Matrix4()
    .makeRotationAxis(new THREE.Vector3(3, 1, 2).normalize(), 1.1)
    .setPosition(-0.9, 1.3, 0.2);
  const bound: number = readCollisionRoundingBound([[UNIT, world]]);
  const stored: number[] = world.elements.map(Math.fround);
  for (let i: number = 0; i < 1_000; ++i) {
    const exact: THREE.Vector3 = new THREE.Vector3(
      AutoMovieGeometryMath.sin(i),
      AutoMovieGeometryMath.sin(2.3 * i),
      AutoMovieGeometryMath.sin(3.7 * i),
    );
    const local: number[] = exact.toArray().map(Math.fround);
    const drawn: number[] = [0, 1, 2].map((row: number): number =>
      [0, 1, 2].reduce(
        (sum: number, column: number): number =>
          Math.fround(
            sum + Math.fround(stored[row + 4 * column]! * local[column]!),
          ),
        stored[row + 12]!,
      ),
    );
    exact.applyMatrix4(world);
    assert.ok(exact.distanceTo(new THREE.Vector3().fromArray(drawn)) * 2 <= bound);
  }
});

test("the bound scales with the scene and keeps a cancelled translation", (): void => {
  const near: number = readCollisionRoundingBound([[UNIT, new THREE.Matrix4()]]);
  const small: THREE.Matrix4 = new THREE.Matrix4().makeScale(0.01, 0.01, 0.01);
  assert.ok(Math.abs(readCollisionRoundingBound([[UNIT, small]]) / near - 0.01) < 1e-12);
  const far: THREE.Box3 = UNIT.clone().translate(new THREE.Vector3(1000, 0, 0));
  const back: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(-1000, 0, 0);
  assert.ok(readCollisionRoundingBound([[far, back]]) > 1000 * near);
});
