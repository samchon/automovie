import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createSymbolSlot } from "./createSymbolSlot";
import { createSymbolTag } from "./createSymbolTag";

describe("createSymbolSlot and createSymbolTag", (): void => {
  test("store non-enumerable own state invisible to JSON, Object.keys, prototypes, and Three.js clone()", (): void => {
    const slot = createSymbolSlot<THREE.Object3D, { readonly id: string }>("testSlot");
    const tag = createSymbolTag<THREE.Object3D>("testTag");
    const node: THREE.Group = new THREE.Group();
    const cyclic: { readonly id: string; self?: unknown } = { id: "hero" };
    cyclic.self = cyclic;

    assert.equal(slot.has(node), false);
    assert.equal(slot.get(node), undefined);
    assert.equal(tag.has(node), false);

    slot.set(node, cyclic);
    tag.add(node);
    assert.equal(slot.has(node), true);
    assert.equal(slot.get(node), cyclic);
    assert.equal(tag.has(node), true);

    // Non-enumerable: Object.keys, userData JSON, and Object3D.clone() never leak or throw.
    assert.equal(Object.keys(node).includes("testSlot"), false);
    assert.deepEqual(JSON.parse(JSON.stringify(node.userData)), {});
    const cloned: THREE.Group = node.clone();
    assert.equal(slot.has(cloned), false);
    assert.equal(slot.get(cloned), undefined);
    assert.equal(tag.has(cloned), false);

    // Own-property check: prototype delegation does not falsely inherit slots/tags.
    const derived: THREE.Object3D = Object.create(node) as THREE.Object3D;
    assert.equal(slot.has(derived), false);
    assert.equal(slot.get(derived), undefined);
    assert.equal(tag.has(derived), false);

    assert.equal(slot.delete(node), true);
    assert.equal(tag.delete(node), true);
    assert.equal(slot.has(node), false);
    assert.equal(tag.has(node), false);
  });
});
