import assert from "node:assert/strict";
import { describe, test } from "node:test";
import * as THREE from "three";

import type { IScenePropBinding } from "./IScenePropBinding";
import { bindScenePropTargets } from "./bindScenePropTargets";

describe("bindScenePropTargets", () => {
  test("binds the frame and each drawn part at its packed offset, skipping undrawn parts", () => {
    const frame: THREE.Object3D = new THREE.Object3D();
    const lid: THREE.Object3D = new THREE.Object3D();
    const wheel: THREE.Object3D = new THREE.Object3D();
    const parts: Map<string, THREE.Object3D> = new Map([
      ["lid", lid],
      ["wheel", wheel],
      ["handle", new THREE.Object3D()],
    ]);
    const bindings: IScenePropBinding[] = bindScenePropTargets(
      ["frame", "part:lid", "part:hinge", "part:wheel"],
      70,
      frame,
      parts,
    );
    // Entries sit 7 values apart: frame 70, lid 77, hinge 84, wheel 91.
    assert.equal(bindings.length, 3);
    assert.equal(bindings[0]?.target, frame);
    assert.equal(bindings[0]?.offset, 70);
    assert.equal(bindings[1]?.target, lid);
    assert.equal(bindings[1]?.offset, 77);
    assert.equal(bindings[2]?.target, wheel);
    assert.equal(bindings[2]?.offset, 91);
  });

  test("binds only the frame of a prop without articulated parts", () => {
    const frame: THREE.Object3D = new THREE.Object3D();
    const bindings: IScenePropBinding[] = bindScenePropTargets(
      ["frame"],
      14,
      frame,
      new Map(),
    );
    assert.equal(bindings.length, 1);
    assert.equal(bindings[0]?.target, frame);
    assert.equal(bindings[0]?.offset, 14);
  });
});
