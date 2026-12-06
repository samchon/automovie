import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMediumLight } from "./IMediumLight";
import type { IMediumLightShadow } from "./IMediumLightShadow";
import { readMediumLightSignature } from "./readMediumLightSignature";

function light(kind: IMediumLight["kind"], shadow: IMediumLightShadow["kind"] | null): IMediumLight {
  return {
    kind,
    color: new THREE.Vector3(1, 1, 1),
    position: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, -1),
    range: 0,
    cone: -1,
    across: new THREE.Vector3(),
    up: new THREE.Vector3(),
    shadow:
      shadow === null
        ? null
        : { kind: shadow, map: new THREE.Texture(), matrix: new THREE.Matrix4(), bias: 0, near: 0.1, far: 10 },
  };
}

describe("readMediumLightSignature", (): void => {
  test("joins each light's kind and shadow kind in light order", (): void => {
    assert.equal(
      readMediumLightSignature([light("spot", "pcf"), light("point", null), light("directional", "vsm")]),
      "spot:pcf,point:none,directional:vsm",
    );
  });

  test("tells lights apart by order and shadow, and is empty without lights", (): void => {
    assert.notEqual(
      readMediumLightSignature([light("spot", null), light("point", null)]),
      readMediumLightSignature([light("point", null), light("spot", null)]),
    );
    assert.notEqual(readMediumLightSignature([light("area", null)]), readMediumLightSignature([light("area", "basic")]));
    assert.equal(readMediumLightSignature([]), "");
  });
});
