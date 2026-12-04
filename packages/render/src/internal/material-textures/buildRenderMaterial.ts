import {
  IAutoMovieMaterial,
  type IAutoMovieColor,
  type IAutoMovieMaterialOverlay,
} from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderDetailNormalShading } from "../../scene/AutoMovieRenderDetailNormalShading";
import { AutoMovieRenderMaterialOverlayShading } from "../../scene/AutoMovieRenderMaterialOverlayShading";
import { AutoMovieRenderProceduralShading } from "../../scene/AutoMovieRenderProceduralShading";
import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import { AutoMovieRenderSubsurfaceShading } from "../../scene/AutoMovieRenderSubsurfaceShading";
import { IAutoMovieRenderTextureResolver } from "../../scene/IAutoMovieRenderTextureResolver";
import { resolveMaterialTexture } from "./resolveMaterialTexture";

/** Build one owned Three physical material for a canonical material record. */
export function buildRenderMaterial(
  material: IAutoMovieMaterial,
  resolveTexture?: IAutoMovieRenderTextureResolver,
): THREE.MeshPhysicalMaterial {
  return AutoMovieRenderSceneResource.constructOwnedResources(
    (
      own: <Resource extends { dispose(): void }>(
        resource: Resource,
      ) => Resource,
    ): THREE.MeshPhysicalMaterial => {
      const c: IAutoMovieColor = material.baseColor;
      const alphaMode: string =
        material.alphaMode ?? (material.opacity < 1 ? "blend" : "opaque");
      const std: THREE.MeshPhysicalMaterial = own(
        new THREE.MeshPhysicalMaterial({
          name: material.name ?? material.id,
          color: new THREE.Color(c.r, c.g, c.b),
          metalness: material.metallic,
          roughness: material.roughness,
          transparent: alphaMode === "blend",
          depthWrite: alphaMode !== "blend",
          opacity: material.opacity,
          // Three's shadow materials copy alpha tests and maps, but do not copy opacity.
          visible: !(
            alphaMode === "blend" &&
            material.opacity === 0 &&
            (material.transmission ?? 0) === 0
          ),
          alphaTest: alphaMode === "mask" ? (material.alphaCutoff ?? 0.5) : 0,
          side:
            material.doubleSided === true ? THREE.DoubleSide : THREE.FrontSide,
          transmission: material.transmission ?? 0,
          ior: material.ior ?? 1.5,
          thickness: material.thickness ?? 0,
          clearcoat: material.clearcoat ?? 0,
          specularIntensity: material.specularIntensity ?? 1,
          anisotropy: material.anisotropy?.strength ?? 0,
          anisotropyRotation:
            ((material.anisotropy?.rotationDeg ?? 0) * Math.PI) / 180,
          // glTF sheen has no intensity factor: a declared lobe is at full
          // intensity and its colour scales it
          sheen: material.sheen === undefined ? 0 : 1,
          sheenRoughness: material.sheen?.roughness ?? 1,
        }),
      );
      if (material.sheen !== undefined)
        std.sheenColor.setRGB(
          material.sheen.color.r,
          material.sheen.color.g,
          material.sheen.color.b,
        );
      if (material.subsurfaceRadius !== undefined)
        AutoMovieRenderSubsurfaceShading.apply(std, material.subsurfaceRadius);
      if (material.procedural !== undefined)
        AutoMovieRenderProceduralShading.applySurface(std, material.procedural);
      std.map = resolveMaterialTexture(
        material.baseColorTexture,
        "srgb",
        resolveTexture,
      );
      const metallicRoughness: THREE.Texture<
        unknown,
        THREE.TextureEventMap
      > | null = resolveMaterialTexture(
        material.metallicRoughnessTexture,
        "linear",
        resolveTexture,
      );
      std.metalnessMap = metallicRoughness;
      std.roughnessMap = metallicRoughness;
      std.normalMap = resolveMaterialTexture(
        material.normalTexture,
        "linear",
        resolveTexture,
      );
      if (material.normalScale !== undefined)
        std.normalScale.setScalar(material.normalScale);
      const detailNormal: THREE.Texture<unknown, THREE.TextureEventMap> | null =
        resolveMaterialTexture(
          material.detailNormalTexture,
          "linear",
          resolveTexture,
        );
      if (detailNormal !== null) {
        if (std.normalMap !== null)
          AutoMovieRenderDetailNormalShading.apply(
            std,
            detailNormal,
            material.detailNormalScale ?? 1,
          );
        else {
          // a detail map alone stands in as the normal map
          std.normalMap = detailNormal;
          std.normalScale.setScalar(material.detailNormalScale ?? 1);
        }
      }
      const overlays: IBuildMaterialOverlay[] = (material.overlays ?? []).map(
        (
          overlay: IAutoMovieMaterialOverlay,
        ): {
          color: THREE.Texture<unknown, THREE.TextureEventMap> | null;
          blend: "multiply" | "replace";
          colorFactor: { r: number; g: number; b: number };
          roughness: number | null;
          normal: THREE.Texture<unknown, THREE.TextureEventMap> | null;
          normalScale: number;
          strength: number;
        } => ({
          color: resolveMaterialTexture(
            overlay.baseColorTexture,
            "srgb",
            resolveTexture,
          ),
          blend: overlay.blend,
          colorFactor: overlay.colorFactor ?? { r: 1, g: 1, b: 1 },
          roughness: overlay.roughness ?? null,
          normal: resolveMaterialTexture(
            overlay.normalTexture,
            "linear",
            resolveTexture,
          ),
          normalScale: overlay.normalScale ?? 1,
          strength: overlay.strength,
        }),
      );
      // an overlay shows only through its colour image; without a resolver there
      // is none, and the material shows alone
      AutoMovieRenderMaterialOverlayShading.apply(
        std,
        overlays.flatMap(
          (overlay: {
            color: THREE.Texture<unknown, THREE.TextureEventMap> | null;
            blend: "multiply" | "replace";
            colorFactor: { r: number; g: number; b: number };
            roughness: number | null;
            normal: THREE.Texture<unknown, THREE.TextureEventMap> | null;
            normalScale: number;
            strength: number;
          }): {
            color: THREE.Texture<unknown, THREE.TextureEventMap>;
            blend: "multiply" | "replace";
            colorFactor: { r: number; g: number; b: number };
            roughness: number | null;
            normal: THREE.Texture<unknown, THREE.TextureEventMap> | null;
            normalScale: number;
            strength: number;
          }[] =>
            overlay.color === null
              ? []
              : [{ ...overlay, color: overlay.color }],
        ),
      );
      std.thicknessMap = resolveMaterialTexture(
        material.thicknessTexture,
        "linear",
        resolveTexture,
      );
      std.anisotropyMap = resolveMaterialTexture(
        material.anisotropy?.texture,
        "linear",
        resolveTexture,
      );
      std.aoMap = resolveMaterialTexture(
        material.occlusionTexture,
        "linear",
        resolveTexture,
      );
      std.aoMapIntensity = material.occlusionStrength ?? 1;
      std.emissiveMap = resolveMaterialTexture(
        material.emissiveTexture,
        "srgb",
        resolveTexture,
      );
      if (material.emissive !== null)
        std.emissive = new THREE.Color(
          material.emissive.r,
          material.emissive.g,
          material.emissive.b,
        );
      else if (std.emissiveMap !== null) std.emissive.setRGB(1, 1, 1);
      return std;
    },
  );
}

interface IBuildMaterialOverlayColorFactor {
  r: number;
  g: number;
  b: number;
}

interface IBuildMaterialOverlay {
  color: THREE.Texture<unknown, THREE.TextureEventMap> | null;
  blend: "multiply" | "replace";
  colorFactor: IBuildMaterialOverlayColorFactor;
  roughness: number | null;
  normal: THREE.Texture<unknown, THREE.TextureEventMap> | null;
  normalScale: number;
  strength: number;
}
