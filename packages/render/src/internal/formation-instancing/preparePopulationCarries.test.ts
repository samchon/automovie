import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { preparePopulationCarries } from "./preparePopulationCarries";

const QUARTER: IAutoMovieRigidTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("preparePopulationCarries", (): void => {
  test("moves a member in its group as its carrier moves it in the world", (): void => {
    // The unit has marched to (5, 1, -2), wheeled, and rolls with its deck.
    const root: THREE.Group = new THREE.Group();
    root.position.set(5, 1, -2);
    root.rotation.set(0.3, 0.8, -0.2);
    const carries = preparePopulationCarries(root, [
      { slots: [2, 7], delta: { position: { x: 1, y: 2, z: 3 }, rotation: QUARTER } },
      { slots: [4], delta: { position: { x: 0, y: -1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    ]);
    assert.deepEqual([...carries.keys()], [2, 7, 4]);
    // One motion serves all the slots of a carrier.
    assert.equal(carries.get(2), carries.get(7));
    root.updateMatrix();
    for (const point of [new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2, 0.5, 4)]) {
      const world: THREE.Vector3 = point.clone().applyMatrix4(root.matrix);
      const turned: THREE.Vector3 = point.clone().applyMatrix4(carries.get(2)!).applyMatrix4(root.matrix);
      // A quarter turn about +Y takes (x, z) to (z, -x).
      assert.ok(turned.distanceTo(new THREE.Vector3(world.z + 1, world.y + 2, 3 - world.x)) < 1e-12);
      const sunk: THREE.Vector3 = point.clone().applyMatrix4(carries.get(4)!).applyMatrix4(root.matrix);
      assert.ok(sunk.distanceTo(new THREE.Vector3(world.x, world.y - 1, world.z)) < 1e-12);
    }
  });

  test("carries nobody without a carrier", (): void => {
    assert.equal(preparePopulationCarries(new THREE.Group(), []).size, 0);
  });
});
