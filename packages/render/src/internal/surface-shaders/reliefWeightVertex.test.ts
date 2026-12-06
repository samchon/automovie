import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reliefWeightVertex } from "./reliefWeightVertex";

describe("reliefWeightVertex", (): void => {
  test("declares the relief attribute and interpolates it from the vertex's own value", (): void => {
    assert.equal(
      reliefWeightVertex("#include <common>\nvoid main() {\n#include <begin_vertex>\n}"),
      [
        "#include <common>",
        "attribute float reliefWeight;",
        "varying float vReliefWeight;",
        "void main() {",
        "#include <begin_vertex>",
        "\tvReliefWeight = reliefWeight;",
        "}",
      ].join("\n"),
    );
  });

  test("adds no fallback where the chunks are absent", (): void => {
    assert.equal(reliefWeightVertex("void main() {}"), "void main() {}");
  });
});
