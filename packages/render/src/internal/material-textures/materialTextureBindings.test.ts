import type { AutoMovieTextureBinding, IAutoMovieMaterial } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { materialTextureBindings } from "./materialTextureBindings";

test("collects bindings in slot order and skips absent textures", () => {
  const plain: IAutoMovieMaterial = {
    id: "matte",
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
  const normal: AutoMovieTextureBinding = { asset: "normal.png", texCoord: 0, colorSpace: "linear" };
  const textured: IAutoMovieMaterial = {
    ...plain,
    baseColorTexture: "albedo.png",
    normalTexture: normal,
    occlusionTexture: null,
    emissiveTexture: "emissive.png",
  };
  assert.deepEqual(materialTextureBindings(plain), []);
  assert.deepEqual(materialTextureBindings(textured), ["albedo.png", normal, "emissive.png"]);
});
