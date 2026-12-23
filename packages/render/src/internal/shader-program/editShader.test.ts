import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { editShader } from "./editShader";

const fragment: string = THREE.ShaderLib.physical.fragmentShader;

describe("editShader", (): void => {
  test("puts code around a chunk, a line and the main function", (): void => {
    const program: string = editShader(fragment, [
      { place: "main", before: "float declared;", after: "opened();" },
      { place: "map_fragment", before: "first();", after: "second();" },
      { place: "tangentNormal", before: "slopes();" },
    ]);
    const order: number[] = [
      "float declared;", "void main() {", "opened();", "first();", "#include <map_fragment>",
      "second();", "slopes();", "normal = normalize( tbn * mapN );",
    ].map((text: string): number => {
      assert.equal(program.split(text).length, 2, text);
      return program.indexOf(text);
    });
    assert.deepEqual(order, order.slice().sort((a: number, b: number): number => a - b));
  });

  test("finds a chunk after its line was edited or the chunk was replaced", (): void => {
    for (const first of [
      { place: "normalSlopes", after: "relief();" },
      { place: "normal_fragment_maps", replace: "relief();" },
    ] as const) {
      const program: string = editShader(fragment, [
        first,
        { place: "normal_fragment_maps", before: "before();", after: "bump();" },
      ]);
      assert.ok(program.indexOf("before();") < program.indexOf("relief();"));
      assert.ok(program.indexOf("relief();") < program.indexOf("bump();"));
    }
  });

  test("runs code put before one line in the order of the edits", (): void => {
    const program: string = editShader(
      editShader(fragment, [{ place: "tangentNormal", before: "first();" }]),
      [{ place: "tangentNormal", before: "second();" }],
    );
    assert.ok(program.includes("first();\nsecond();\nnormal = normalize( tbn * mapN );"));
  });

  test("names the place that a program holds no or many times", (): void => {
    assert.throws((): string => editShader("void main() {}", [{ place: "diffuseSum", after: "x();" }]),
      /0 times.*diffuseSum/u);
    assert.throws((): string => editShader("#include <common>\n#include <common>", [{ place: "common", after: "x();" }]),
      /2 times.*common/u);
    assert.equal(editShader("void main() {}", [{ place: "common", after: "x();", optional: true }]), "void main() {}");
  });
});
