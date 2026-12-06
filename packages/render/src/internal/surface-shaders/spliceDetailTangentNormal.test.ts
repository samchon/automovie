import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DETAIL_NORMAL_TARGET } from "./DETAIL_NORMAL_TARGET";
import { spliceDetailTangentNormal } from "./spliceDetailTangentNormal";

const fragment: string = THREE.ShaderLib.physical.fragmentShader;

describe("spliceDetailTangentNormal", (): void => {
  test("expands three's normal-map chunk and inserts the code just before mapN becomes the normal", (): void => {
    const spliced: string = spliceDetailTangentNormal(fragment, "mapN.xy *= 2.0;");
    assert.equal(spliced.includes("#include <normal_fragment_maps>"), false);
    assert.equal(spliced.split(DETAIL_NORMAL_TARGET).length, 2);
    assert.ok(spliced.includes(`mapN.xy *= 2.0;\n\t${DETAIL_NORMAL_TARGET}`));
  });

  test("composes later splices after earlier ones, expanding the chunk only once", (): void => {
    const twice: string = spliceDetailTangentNormal(spliceDetailTangentNormal(fragment, "first();"), "second();");
    assert.ok(twice.includes(`first();\n\tsecond();\n\t${DETAIL_NORMAL_TARGET}`));
    assert.equal(twice.split(DETAIL_NORMAL_TARGET).length, 2);
  });

  test("refuses a shader without the tangent-space line", (): void => {
    assert.throws((): string => spliceDetailTangentNormal("void main() {}", "x();"), /tangent-space line/u);
  });
});
