import * as THREE from "three";
import { LineSegments2 } from "#three-addon/lines/LineSegments2";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLine } from "./isLine";

describe("isLine", (): void => {
  test("recognizes a line strip, loop and segment list", (): void => {
    for (const object of [new THREE.Line(), new THREE.LineLoop(), new THREE.LineSegments()])
      assert.equal(isLine(object), true, object.type);
  });

  test("rejects a screen-space line, which three draws as a mesh, and other drawables", (): void => {
    for (const object of [new LineSegments2(), new THREE.Mesh(), new THREE.Points(), new THREE.Object3D()])
      assert.equal(isLine(object), false, object.type);
  });
});
