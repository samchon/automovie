import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";
import { LineSegments2 } from "#three-addon/lines/LineSegments2";

import { isDrawn } from "./isDrawn";

describe("isDrawn", (): void => {
  test("recognizes every object that draws with materials", (): void => {
    for (const object of [
      new THREE.Mesh(),
      new THREE.SkinnedMesh(),
      new LineSegments2(),
      new THREE.Line(),
      new THREE.LineSegments(),
      new THREE.Points(),
      new THREE.Sprite(),
    ])
      assert.equal(isDrawn(object), true, object.type);
  });

  test("rejects nodes, bones, lights and cameras", (): void => {
    for (const object of [
      new THREE.Object3D(),
      new THREE.Group(),
      new THREE.Bone(),
      new THREE.PointLight(),
      new THREE.PerspectiveCamera(),
      new THREE.Scene(),
    ])
      assert.equal(isDrawn(object), false, object.type);
  });
});
