import { AutoMovieEngineRenderTexture } from "@automovie/engine";
import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * Engine's binding owner reads one asset identity from both binding forms and
 * normalizes shorthand once per slot, and Render's material build hands its
 * texture resolver only the canonical reference.
 *
 * Scenarios:
 *
 * 1. A bare id is its own asset and a structured binding names its asset.
 * 2. Color and data slots normalize the same bare id to UV0 in their own color
 *    space, while an explicit reference is returned as the same object.
 * 3. A material build resolves bare base-color and normal ids as references in
 *    sRGB and linear, and passes a structured emissive reference unchanged.
 */
export function test_render_scene_texture_binding_asset(): void {
  TestValidator.equals(
    "string",
    AutoMovieEngineRenderTexture.bindingAsset("wood.png"),
    "wood.png",
  );
  TestValidator.equals(
    "structured",
    AutoMovieEngineRenderTexture.bindingAsset({
      asset: "brick.png",
      texCoord: 0,
      colorSpace: "srgb",
    }),
    "brick.png",
  );

  const explicit: IAutoMovieTextureReference = {
    asset: "brick.png",
    texCoord: 0,
    colorSpace: "linear",
    coordinateSource: "source-uv",
  };
  const color: IAutoMovieTextureReference =
    AutoMovieEngineRenderTexture.normalizeBinding("brick.png", "srgb");
  const data: IAutoMovieTextureReference =
    AutoMovieEngineRenderTexture.normalizeBinding("brick.png", "linear");
  TestValidator.equals(
    "the shared shorthand uses UV0 and the actual slot color space",
    [color, data],
    [
      { asset: "brick.png", texCoord: 0, colorSpace: "srgb" },
      { asset: "brick.png", texCoord: 0, colorSpace: "linear" },
    ],
  );
  TestValidator.predicate(
    "raw and normalized forms retain the same asset identity",
    AutoMovieEngineRenderTexture.normalizeBinding(explicit, "srgb") ===
      explicit &&
      ["brick.png", color, data, explicit].every(
        (binding: string | IAutoMovieTextureReference): boolean =>
          AutoMovieEngineRenderTexture.bindingAsset(binding) === "brick.png",
      ),
  );

  const glow: IAutoMovieTextureReference = {
    asset: "glow.png",
    texCoord: 0,
    colorSpace: "srgb",
  };
  const material: IAutoMovieMaterial = {
    id: "m",
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: "albedo.png",
    normalTexture: "normal.png",
    emissiveTexture: glow,
  };
  const received: Map<string, IAutoMovieTextureReference> = new Map();
  AutoMovieRenderMaterial.build(
    material,
    (reference: IAutoMovieTextureReference): THREE.Texture => {
      received.set(reference.asset, reference);
      return new THREE.Texture();
    },
  );
  TestValidator.equals(
    "bare ids reach the resolver as slot-normalized references",
    [received.get("albedo.png"), received.get("normal.png")],
    [
      { asset: "albedo.png", texCoord: 0, colorSpace: "srgb" },
      { asset: "normal.png", texCoord: 0, colorSpace: "linear" },
    ],
  );
  TestValidator.predicate(
    "a structured reference reaches the resolver unchanged",
    received.get("glow.png") === glow,
  );
}
