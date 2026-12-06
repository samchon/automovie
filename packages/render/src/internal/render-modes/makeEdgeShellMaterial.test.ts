import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeEdgeShellMaterial } from "./makeEdgeShellMaterial";

test("makes a clipped white back-face shell pushed out along the normal by the edge width", () => {
  const material: THREE.ShaderMaterial = makeEdgeShellMaterial(0.02);
  assert.equal(material.side, THREE.BackSide);
  assert.equal(material.clipping, true);
  assert.equal(material.uniforms.edgeWidth?.value, 0.02);
  assert.ok(material.vertexShader.includes("transformed += normalize(objectNormal) * edgeWidth;"));
  assert.ok(material.fragmentShader.includes("gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);"));
  assert.notEqual(makeEdgeShellMaterial(0.02), material);
});
