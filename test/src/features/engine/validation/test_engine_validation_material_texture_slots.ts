import { AutoMovieEngineModelValidation } from "@automovie/engine";
import type { IAutoMovieMaterial } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `materialTextureSlots` lists every texture a material binds with the color
 * space it is read in: colour slots (base colour, emissive, an overlay's base
 * colour) in sRGB, data slots (normals, occlusion, metal-roughness, thickness,
 * anisotropy) linear, in declaration order, skipping unbound slots.
 *
 * Scenario: a material binding base colour, normal and emissive, with one
 * overlay binding base colour and no normal, lists exactly those four, each
 * bare id normalized once to UV set 0 in its slot's color space.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers bound base-color, normal, emissive and overlay texture slots and their reading spaces.
 * @evidence contracts/development/testing.md#behavioral-verification Calls materialTextureSlots on a literal material binding the three base slots and only the overlay's color slot.
 * @evidence contracts/development/testing.md#independent-expectations The three color slots carry sRGB and the normal slot is linear. The unbound overlay normal is absent. The ordered list is derived from the declared slot definitions.
 */
export function test_engine_validation_material_texture_slots(): void {
  const material: IAutoMovieMaterial = {
    id: "oak",
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: "oak-albedo",
    normalTexture: "oak-normal",
    emissiveTexture: "oak-glow",
    occlusionTexture: null,
    overlays: [
      {
        baseColorTexture: "grime",
        blend: "multiply",
        normalTexture: null,
        strength: 0.5,
      },
    ],
  };
  TestValidator.equals(
    "every bound slot and its color space",
    AutoMovieEngineModelValidation.materialTextureSlots(material),
    [
      {
        path: ".baseColorTexture",
        reference: { asset: "oak-albedo", texCoord: 0, colorSpace: "srgb" },
        colorSpace: "srgb",
      },
      {
        path: ".normalTexture",
        reference: { asset: "oak-normal", texCoord: 0, colorSpace: "linear" },
        colorSpace: "linear",
      },
      {
        path: ".emissiveTexture",
        reference: { asset: "oak-glow", texCoord: 0, colorSpace: "srgb" },
        colorSpace: "srgb",
      },
      {
        path: ".overlays[0].baseColorTexture",
        reference: { asset: "grime", texCoord: 0, colorSpace: "srgb" },
        colorSpace: "srgb",
      },
    ],
  );
}
