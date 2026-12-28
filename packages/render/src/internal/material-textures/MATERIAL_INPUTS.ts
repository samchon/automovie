import type {
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialOverlayShading } from "../../scene/inspection/IAutoMovieRenderMaterialOverlayShading";
import { prepareCartoonIllustration } from "../cartoon-drawing/prepareCartoonIllustration";
import { readCartoonBands } from "../cartoon-drawing/readCartoonBands";
import { readCartoonInk } from "../cartoon-drawing/readCartoonInk";
import { applySubsurfaceShading } from "../subsurface-scattering/applySubsurfaceShading";
import { applyAnisotropyFrameShading } from "../surface-shaders/applyAnisotropyFrameShading";
import { applyDetailNormalShading } from "../surface-shaders/applyDetailNormalShading";
import { applyFibreShading } from "../surface-shaders/applyFibreShading";
import { applyMaterialOverlayShading } from "../surface-shaders/applyMaterialOverlayShading";
import { applyProceduralSurfaceShading } from "../surface-shaders/applyProceduralSurfaceShading";
import type { IMaterialInput } from "./IMaterialInput";
import { applyCoverageMipmaps } from "./applyCoverageMipmaps";
import { applyVolumeAttenuation } from "./applyVolumeAttenuation";

/**
 * Every field of a declared material and what it does to the drawn one, in the
 * order the fields are written. The builder and the list of textures both read
 * this table, and a field without a row does not compile.
 *
 * A row may read what the rows above it wrote. The effects that patch a shader
 * are named in its program key in the order they stand here.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the settings of a decal's
 * material
 */
export const MATERIAL_INPUTS: {
  readonly [Key in keyof Required<IAutoMovieMaterial>]: IMaterialInput<
    IAutoMovieMaterial[Key]
  >;
} = {
  id: {
    write: (target, id) => {
      target.name = id;
    },
  },
  name: {
    write: (target, name) => {
      target.name = name;
    },
  },
  baseColor: {
    write: (target, { r, g, b }) => {
      target.color.setRGB(r, g, b);
    },
  },
  metallic: {
    write: (target, metallic) => {
      target.metalness = metallic;
    },
  },
  roughness: {
    write: (target, roughness) => {
      target.roughness = roughness;
    },
  },
  bands: {
    write: (target, bands) => {
      // Plain data follows a material clone, including copies for morph pieces.
      const paint = readCartoonBands(target, bands);
      if (paint !== undefined) target.userData.automovieCartoonBands = paint;
    },
  },
  illustration: {
    textures: ({ matcap }) => [matcap],
    write: prepareCartoonIllustration,
  },
  ink: {
    write: (target, ink) => {
      const accepted: IAutoMovieMaterial["ink"] = readCartoonInk(target, ink);
      if (Object.keys(accepted).length !== 0)
        target.userData.automovieCartoonInk = accepted;
    },
  },
  // The two fields below say how the opacity is drawn, and its row reads them.
  alphaMode: {},
  alphaCutoff: {},
  opacity: {
    write: (target, opacity, { material, alphaMode }) => {
      const blend: boolean = alphaMode === "blend";
      target.opacity = opacity;
      target.transparent = blend;
      target.depthWrite = !blend;
      // A fully transparent blend contributes no coverage to guide passes.
      target.visible = !(
        blend &&
        opacity === 0 &&
        (material.transmission ?? 0) === 0
      );
      if (alphaMode === "mask")
        // The default cutoff of glTF 2.0, `material.alphaCutoff`.
        target.alphaTest = material.alphaCutoff ?? 0.5;
    },
  },
  doubleSided: {
    write: (target, both) => {
      if (both) target.side = THREE.DoubleSide;
    },
  },
  decal: {
    write: (target, decal) => {
      if (!decal) return;
      // The decal material of three.js 3fd1b8ca65
      // (`examples/webgl_decals.html`, MIT) draws over its surface so.
      target.polygonOffset = true;
      target.polygonOffsetFactor = -4;
    },
  },
  transmission: {
    write: (target, transmission) => {
      target.transmission = transmission;
    },
  },
  ior: {
    write: (target, ior) => {
      target.ior = ior;
    },
  },
  thickness: {
    write: (target, thickness) => {
      target.thickness = thickness;
    },
  },
  clearcoat: {
    write: (target, clearcoat) => {
      target.clearcoat = clearcoat;
    },
  },
  clearcoatRoughness: {
    write: (target, roughness) => {
      target.clearcoatRoughness = roughness;
    },
  },
  specularIntensity: {
    write: (target, intensity) => {
      target.specularIntensity = intensity;
    },
  },
  sheen: {
    write: (target, { color, roughness }) => {
      // The sheen of glTF has no intensity: a declared lobe is at full
      // intensity and its colour scales it.
      target.sheen = 1;
      target.sheenRoughness = roughness;
      target.sheenColor.setRGB(color.r, color.g, color.b);
    },
  },
  volumeAttenuation: { write: applyVolumeAttenuation },
  procedural: { write: applyProceduralSurfaceShading },
  baseColorTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { alphaMode, texture }) => {
      target.map = texture(binding, "srgb");
      if (alphaMode === "mask" && target.map !== null)
        applyCoverageMipmaps(target.map, target.alphaTest);
    },
  },
  metallicRoughnessTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { texture }) => {
      const map: THREE.Texture | null = texture(binding, "linear");
      target.metalnessMap = map;
      target.roughnessMap = map;
    },
  },
  normalTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { texture }) => {
      target.normalMap = texture(binding, "linear");
    },
  },
  normalScale: {
    write: (target, scale) => {
      target.normalScale.setScalar(scale);
    },
  },
  // The scale of the detail map, which the row of the map reads.
  detailNormalScale: {},
  detailNormalTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { material, texture }) => {
      const detail: THREE.Texture | null = texture(binding, "linear");
      if (detail === null) return;
      const scale: number = material.detailNormalScale ?? 1;
      if (target.normalMap !== null)
        applyDetailNormalShading(target, detail, scale);
      else {
        // A detail map alone stands in as the normal map.
        target.normalMap = detail;
        target.normalScale.setScalar(scale);
      }
    },
  },
  occlusionTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { texture }) => {
      target.aoMap = texture(binding, "linear");
    },
  },
  occlusionStrength: {
    write: (target, strength) => {
      target.aoMapIntensity = strength;
    },
  },
  emissive: {
    write: (target, { r, g, b }) => {
      target.emissive.setRGB(r, g, b);
    },
  },
  emissiveTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { material, texture }) => {
      target.emissiveMap = texture(binding, "srgb");
      // A map without a stated colour glows as it is.
      if (target.emissiveMap !== null && material.emissive === null)
        target.emissive.setRGB(1, 1, 1);
    },
  },
  thicknessTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { texture }) => {
      target.thicknessMap = texture(binding, "linear");
    },
  },
  // It reads the thickness and its texture, so it stands below their rows.
  subsurfaceRadius: {
    write: (target, radius) => applySubsurfaceShading(target, radius),
  },
  specularIntensityTexture: {
    textures: (binding) => [binding],
    write: (target, binding, { texture }) => {
      target.specularIntensityMap = texture(binding, "linear");
    },
  },
  anisotropy: {
    textures: (anisotropy) => [anisotropy.texture],
    write: (target, anisotropy, { texture }) => {
      target.anisotropy = anisotropy.strength;
      target.anisotropyRotation = THREE.MathUtils.degToRad(
        anisotropy.rotationDeg,
      );
      target.anisotropyMap = texture(anisotropy.texture, "linear");
      applyAnisotropyFrameShading(target);
    },
  },
  fibre: {
    write: (target, fibre) => applyFibreShading(target, fibre),
  },
  overlays: {
    textures: (overlays) =>
      overlays.flatMap((overlay) => [
        overlay.baseColorTexture,
        overlay.normalTexture,
      ]),
    write: (target, overlays, { texture }) =>
      applyMaterialOverlayShading(
        target,
        overlays.flatMap(
          (
            overlay: IAutoMovieMaterialOverlay,
          ): IAutoMovieRenderMaterialOverlayShading[] => {
            const color: THREE.Texture | null = texture(
              overlay.baseColorTexture,
              "srgb",
            );
            const normal: THREE.Texture | null = texture(
              overlay.normalTexture,
              "linear",
            );
            // An overlay shows only through its colour image; without one the
            // material shows alone.
            return color === null
              ? []
              : [
                  {
                    color,
                    blend: overlay.blend,
                    colorFactor: overlay.colorFactor ?? { r: 1, g: 1, b: 1 },
                    roughness: overlay.roughness ?? null,
                    normal,
                    normalScale: overlay.normalScale ?? 1,
                    strength: overlay.strength,
                  },
                ];
          },
        ),
      ),
  },
  // Wear needs the mesh it lies on, so `applyWearShading` adds it there.
  wear: {},
  // Planar mirror reflection metadata is preserved for reflection pass planning (#8800).
  reflection: {
    write: (target, reflection) => {
      target.userData.automovieReflection = { ...reflection };
    },
  },
};
