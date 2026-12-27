import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { materialOverlayVertex } from "./materialOverlayVertex";

describe("materialOverlayVertex", (): void => {
  test("passes each overlay's colour UV, and a normal UV only for overlays with a normal", (): void => {
    const shader: string = materialOverlayVertex("#include <common>\n#include <uv_vertex>", [
      { blend: "multiply", roughness: false, normal: true },
      { blend: "replace", roughness: true, normal: false },
    ]);
    assert.deepEqual(shader.match(/(?<=varying vec2 )\w+/gu), ["vOverlayColorUv0", "vOverlayNormalUv0", "vOverlayColorUv1"]);
  });

  test("leaves the shader as it was for no overlays", (): void => {
    assert.equal(materialOverlayVertex("#include <common>\n#include <uv_vertex>", []), "#include <common>\n#include <uv_vertex>");
  });
});
