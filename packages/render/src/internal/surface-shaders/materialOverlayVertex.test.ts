import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { materialOverlayVertex } from "./materialOverlayVertex";

describe("materialOverlayVertex", (): void => {
  test("passes each overlay's colour UV, and a normal UV only for overlays with a normal", (): void => {
    const shader: string = materialOverlayVertex("#include <common>\n#include <uv_vertex>", [
      { blend: "multiply", roughness: false, normal: true },
      { blend: "replace", roughness: true, normal: false },
    ]);
    assert.equal(
      shader,
      [
        "#include <common>",
        "uniform mat3 overlayColorTransform0;",
        "varying vec2 vOverlayColorUv0;",
        "uniform mat3 overlayNormalTransform0;",
        "varying vec2 vOverlayNormalUv0;",
        "uniform mat3 overlayColorTransform1;",
        "varying vec2 vOverlayColorUv1;",
        [
          "#include <uv_vertex>",
          "vOverlayColorUv0 = ( overlayColorTransform0 * vec3( uv, 1.0 ) ).xy;",
          "vOverlayNormalUv0 = ( overlayNormalTransform0 * vec3( uv, 1.0 ) ).xy;",
          "vOverlayColorUv1 = ( overlayColorTransform1 * vec3( uv, 1.0 ) ).xy;",
        ].join("\n\t"),
      ].join("\n"),
    );
  });

  test("leaves the shader as it was for no overlays", (): void => {
    assert.equal(materialOverlayVertex("#include <common>\n#include <uv_vertex>", []), "#include <common>\n#include <uv_vertex>");
  });
});
