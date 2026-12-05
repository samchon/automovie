import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderMaterial } from "../index";

describe("material texture resolution", (): void => {
  test(
    "resolves each shorthand texture in its slot's color space and preserves explicit references",
    (): void => {
      const glow: IAutoMovieTextureReference = {
        asset: "glow.png",
        texCoord: 0,
        colorSpace: "srgb",
      };
      const material: IAutoMovieMaterial = {
        id: "laminate",
        name: null,
        baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
        metallic: 0,
        roughness: 1,
        emissive: null,
        opacity: 1,
        baseColorTexture: "albedo.png",
        normalTexture: "relief.png",
        emissiveTexture: glow,
      };
      const requests: Map<string, IAutoMovieTextureReference> = new Map();
      const rendered = AutoMovieRenderMaterial.build(
        material,
        (reference: IAutoMovieTextureReference): THREE.Texture => {
          requests.set(reference.asset, reference);
          return new THREE.Texture();
        },
      );
      try {
        assert.deepEqual(requests.get("albedo.png"), {
          asset: "albedo.png",
          texCoord: 0,
          colorSpace: "srgb",
        });
        assert.deepEqual(requests.get("relief.png"), {
          asset: "relief.png",
          texCoord: 0,
          colorSpace: "linear",
        });
        assert.equal(requests.get("glow.png"), glow);
      } finally {
        rendered.dispose();
      }
    },
  );
});
