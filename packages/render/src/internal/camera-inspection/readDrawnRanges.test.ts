import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";
import { readDrawnRanges } from "./readDrawnRanges";

function quad(indexed: boolean): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Array(18).fill(0), 3));
  if (indexed) geometry.setIndex([0, 1, 2, 3, 4, 5, 0, 2, 4]);
  return geometry;
}

function spans(ranges: IDrawnMaterialRange[]): [number, number, string][] {
  return ranges.map((range: IDrawnMaterialRange): [number, number, string] => [range.start, range.end, range.material.name]);
}

function material(name: string, visible: boolean = true): THREE.Material {
  const made: THREE.Material = new THREE.MeshBasicMaterial({ visible });
  made.name = name;
  return made;
}

describe("readDrawnRanges", (): void => {
  test("draws a single-material mesh over its whole index or vertex count", (): void => {
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(quad(true), material("a")))), [[0, 9, "a"]]);
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(quad(false), material("a")))), [[0, 6, "a"]]);
  });

  test("clips a single-material mesh to its draw range and ignores its groups", (): void => {
    const geometry: THREE.BufferGeometry = quad(true);
    geometry.setDrawRange(3, 4);
    geometry.addGroup(0, 3, 0);
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(geometry, material("a")))), [[3, 7, "a"]]);
    geometry.setDrawRange(6, 100);
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(geometry, material("a")))), [[6, 9, "a"]]);
  });

  test("draws nothing for a hidden material or an empty draw range", (): void => {
    assert.deepEqual(readDrawnRanges(new THREE.Mesh(quad(true), material("a", false))), []);
    const empty: THREE.BufferGeometry = quad(true);
    empty.setDrawRange(9, 10);
    assert.deepEqual(readDrawnRanges(new THREE.Mesh(empty, material("a"))), []);
  });

  test("draws a multi-material mesh only through its groups, clipped to the draw range", (): void => {
    const geometry: THREE.BufferGeometry = quad(true);
    geometry.addGroup(0, 3, 1);
    geometry.addGroup(3, 3, 0);
    geometry.addGroup(6, 3, 1);
    geometry.setDrawRange(1, 7);
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(geometry, [material("a"), material("b")]))), [
      [1, 3, "b"],
      [3, 6, "a"],
      [6, 8, "b"],
    ]);
  });

  test("skips a group whose material is missing or hidden, and draws nothing without groups", (): void => {
    const geometry: THREE.BufferGeometry = quad(true);
    geometry.addGroup(0, 3, 0);
    geometry.addGroup(3, 3, 1);
    geometry.addGroup(6, 3, 5);
    assert.deepEqual(spans(readDrawnRanges(new THREE.Mesh(geometry, [material("a"), material("b", false)]))), [[0, 3, "a"]]);
    assert.deepEqual(readDrawnRanges(new THREE.Mesh(quad(true), [material("a")])), []);
  });
});
