import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareFluidSurfaceIndex } from "./prepareFluidSurfaceIndex";

describe("prepareFluidSurfaceIndex", (): void => {
  function index(geometry: THREE.BufferGeometry): THREE.BufferAttribute {
    const installed: THREE.BufferAttribute | null = geometry.getIndex();
    assert.ok(installed !== null);
    return installed;
  }

  test("copies same-width, same-count values into the storage it installed", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const upload = prepareFluidSurfaceIndex(geometry);
    upload([0, 1, 2]);
    const first: THREE.BufferAttribute = index(geometry);
    const storage: THREE.TypedArray = first.array;
    const version: number = first.version;
    first.addUpdateRange(0, 1);
    const values: number[] = [2, 0, 1];
    upload(values);
    // The caller's list stays its own after the copy.
    values[0] = 9;
    assert.equal(index(geometry), first);
    assert.equal(first.array, storage);
    assert.deepEqual(Array.from(first.array), [2, 0, 1]);
    assert.equal(first.version, version + 1);
    // A full copy uploads the whole buffer.
    assert.equal(first.updateRanges.length, 0);
  });

  test("switches width at three.js's 0xffff restart value and keeps the version rising", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const upload = prepareFluidSurfaceIndex(geometry);
    upload([0, 1, 0xfffe]);
    const narrow: THREE.BufferAttribute = index(geometry);
    assert.ok(narrow.array instanceof Uint16Array);
    upload([0, 1, 0xffff]);
    const wide: THREE.BufferAttribute = index(geometry);
    assert.notEqual(wide, narrow);
    assert.ok(wide.array instanceof Uint32Array);
    assert.ok(wide.version > narrow.version);
    upload([1, 0x10000, 0]);
    assert.equal(index(geometry), wide);
    upload([1, 0xfffe, 0]);
    const demoted: THREE.BufferAttribute = index(geometry);
    assert.ok(demoted.array instanceof Uint16Array);
    assert.ok(demoted.version > wide.version);
  });

  test("reads no value to choose the width where the vertices are few enough", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
    const upload = prepareFluidSurfaceIndex(geometry);
    upload([0, 1, 2]);
    let reads: number = 0;
    const values: number[] = [2, 1, 0];
    upload(new Proxy(values, {
      get: (target, key): unknown => {
        if (typeof key === "string" && key !== "length") ++reads;
        return Reflect.get(target, key);
      },
    }));
    assert.deepEqual(Array.from(index(geometry).array), values);
    // Only the copy reads each value.
    assert.equal(reads, 3);
  });

  test("installs fresh storage when the count or the installed attribute changed", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const upload = prepareFluidSurfaceIndex(geometry);
    const changes: readonly (readonly [string, (attribute: THREE.BufferAttribute) => void])[] = [
      ["count", (): void => {}],
      ["array", (attribute): void => {
        attribute.array = new Uint16Array([3, 4, 5]);
      }],
      ["normalized", (attribute): void => {
        attribute.normalized = true;
      }],
      ["foreign", (): void => {
        geometry.setIndex(new THREE.Uint16BufferAttribute([3, 4, 5], 1));
      }],
    ];
    for (const [name, change] of changes) {
      upload([0, 1, 2]);
      const before: THREE.BufferAttribute = index(geometry);
      change(before);
      const replaced: THREE.BufferAttribute = index(geometry);
      const kept: number[] = Array.from(replaced.array);
      upload(name === "count" ? [0, 1, 2, 2, 1, 0] : [2, 1, 0]);
      const after: THREE.BufferAttribute = index(geometry);
      assert.notEqual(after, replaced, name);
      // Storage this writer no longer owns keeps its values and version.
      assert.deepEqual(Array.from(replaced.array), kept, name);
      assert.ok(after.version > replaced.version, name);
    }
  });

  test("installs an empty index for a mesh without one", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    prepareFluidSurfaceIndex(geometry)(null);
    assert.equal(index(geometry).count, 0);
  });
});
