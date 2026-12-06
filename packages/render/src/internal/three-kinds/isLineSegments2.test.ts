import * as THREE from "three";
import { Line2 } from "#three-addon/lines/Line2";
import { LineSegments2 } from "#three-addon/lines/LineSegments2";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLineSegments2 } from "./isLineSegments2";

describe("isLineSegments2", (): void => {
  test("recognizes a screen-space segment line and its Line2 subclass", (): void => {
    assert.equal(isLineSegments2(new LineSegments2()), true);
    assert.equal(isLineSegments2(new Line2()), true);
  });

  test("rejects three's one-pixel lines and a plain mesh", (): void => {
    for (const object of [new THREE.LineSegments(), new THREE.Line(), new THREE.Mesh()])
      assert.equal(isLineSegments2(object), false, object.type);
  });
});
