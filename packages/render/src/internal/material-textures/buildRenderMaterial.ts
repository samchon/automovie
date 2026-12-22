import { AutoMovieGeometryRenderMaterial } from "@automovie/geometry";
import {
  IAutoMovieMaterial,
  type IAutoMovieColor,
  type IAutoMovieMaterialOverlay,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialOverlayShading } from "../../scene/inspection/IAutoMovieRenderMaterialOverlayShading";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { applySubsurfaceShading } from "../subsurface-scattering/applySubsurfaceShading";
import { applyDetailNormalShading } from "../surface-shaders/applyDetailNormalShading";
import { applyMaterialOverlayShading } from "../surface-shaders/applyMaterialOverlayShading";
import { applyProceduralSurfaceShading } from "../surface-shaders/applyProceduralSurfaceShading";
import { AUTHORED_BLEND } from "./AUTHORED_BLEND";
import { applyCoverageMipmaps } from "./applyCoverageMipmaps";
import { applyVolumeAttenuation } from "./applyVolumeAttenuation";
import { resolveMaterialTexture } from "./resolveMaterialTexture";

/** Build one owned Three physical material for a canonical material record. */
export function buildRenderMaterial(
  material: IAutoMovieMaterial,
  resolveTexture?: AutoMovieRenderTextureResolver,
): THREE.MeshPhysicalMaterial {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): THREE.MeshPhysicalMaterial => {
      const c: IAutoMovieColor = material.baseColor;
      const alphaMode: string =
        AutoMovieGeometryRenderMaterial.alphaMode(material);
      const std: THREE.MeshPhysicalMaterial = own(
        new THREE.MeshPhysicalMaterial({
          name: material.name ?? material.id,
          color: new THREE.Color(c.r, c.g, c.b),
          metalness: material.metallic,
          roughness: material.roughness,
          transparent: alphaMode === "blend",
          depthWrite: alphaMode !== "blend",
          opacity: material.opacity,
          // A fully transparent blend contributes no coverage to guide passes.
          visible: !(
            alphaMode === "blend" &&
            material.opacity === 0 &&
            (material.transmission ?? 0) === 0
          ),
          alphaTest: alphaMode === "mask" ? (material.alphaCutoff ?? 0.5) : 0,
          side:
            material.doubleSided === true ? THREE.DoubleSide : THREE.FrontSide,
          // The decal material of three.js 3fd1b8ca65
          // (`examples/webgl_decals.html`, MIT) draws over its surface so.
          ...(material.decal === true
            ? { polygonOffset: true, polygonOffsetFactor: -4 }
            : {}),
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
      if (alphaMode === "blend") std.userData[AUTHORED_BLEND] = true;
      if (material.volumeAttenuation !== undefined)
        applyVolumeAttenuation(std, material.volumeAttenuation);
      if (material.sheen !== undefined)
        std.sheenColor.setRGB(
          material.sheen.color.r,
          material.sheen.color.g,
          material.sheen.color.b,
        );
      if (material.subsurfaceRadius !== undefined)
        applySubsurfaceShading(std, material.subsurfaceRadius);
      if (material.procedural !== undefined)
        applyProceduralSurfaceShading(std, material.procedural);
      std.map = resolveMaterialTexture(
        material.baseColorTexture,
        "srgb",
        resolveTexture,
      );
      if (alphaMode === "mask" && std.map !== null)
        applyCoverageMipmaps(std.map, std.alphaTest);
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
          applyDetailNormalShading(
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
      // an overlay shows only through its colour image; without a resolver there
      // is none, and the material shows alone
      applyMaterialOverlayShading(
        std,
        (material.overlays ?? []).flatMap(
          (
            overlay: IAutoMovieMaterialOverlay,
          ): IAutoMovieRenderMaterialOverlayShading[] => {
            const color: THREE.Texture | null = resolveMaterialTexture(
              overlay.baseColorTexture,
              "srgb",
              resolveTexture,
            );
            const normal: THREE.Texture | null = resolveMaterialTexture(
              overlay.normalTexture,
              "linear",
              resolveTexture,
            );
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
      );
      std.thicknessMap = resolveMaterialTexture(
        material.thicknessTexture,
        "linear",
        resolveTexture,
      );
      std.specularIntensityMap = resolveMaterialTexture(
        material.specularIntensityTexture,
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
