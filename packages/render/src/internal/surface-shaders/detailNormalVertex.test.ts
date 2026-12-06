import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { detailNormalVertex } from "./detailNormalVertex";

describe("detailNormalVertex", (): void => {
  test("declares the detail transform and passes the transformed first UV set after three's UV chunk", (): void => {
    assert.equal(
      detailNormalVertex("#include <common>\nvoid main() {\n#include <uv_vertex>\n}"),
      [
        "#include <common>",
        "uniform mat3 detailNormalTransform;",
        "varying vec2 vDetailNormalUv;",
        "void main() {",
        "#include <uv_vertex>",
        "\tvDetailNormalUv = ( detailNormalTransform * vec3( uv, 1.0 ) ).xy;",
        "}",
      ].join("\n"),
    );
  });

  test("leaves a shader without the two chunks unchanged", (): void => {
    assert.equal(detailNormalVertex("void main() {}"), "void main() {}");
  });
});
