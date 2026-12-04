import { AutoMovieEnginePractical } from "@automovie/engine";
import {
  IAutoMovieMaterial,
  type AutoMovieBuiltinTexturePurpose,
  type IAutoMovieColor,
  type IAutoMovieMaterialOverlay,
  type IAutoMovieRenderTextureResidency,
  type IAutoMovieShot,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderDetailNormalShading } from "./AutoMovieRenderDetailNormalShading";
import { AutoMovieRenderMaterialOverlayShading } from "./AutoMovieRenderMaterialOverlayShading";
import { AutoMovieRenderProceduralShading } from "./AutoMovieRenderProceduralShading";
import { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import { AutoMovieRenderSceneTexture } from "./AutoMovieRenderSceneTexture";
import { AutoMovieRenderSubsurfaceShading } from "./AutoMovieRenderSubsurfaceShading";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderMaterialShaderPatch } from "./IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import { IAutoMovieRenderTextureResolver } from "./IAutoMovieRenderTextureResolver";
import { readMaterialShaderPatches } from "../internal/material-textures/readMaterialShaderPatches";
import { resolveMaterialTexture } from "../internal/material-textures/resolveMaterialTexture";

/** Public operations for Auto Movie Render Material. */
export namespace AutoMovieRenderMaterial {
  /** Scene state and previously retained observations for one texture scope. */
  export interface IReadMaterialTextureSourcesProps {
    /** Stable scope that groups the renderer observations. */
    scope: string;
    /** Renderer whose extensions determine the area-light texture sources. */
    renderer: IReadMaterialTextureSourcesPropsRenderer;
    /** Scene whose live material textures are observed. */
    scene: THREE.Scene;
    /** Earlier rows retained by the caller for the same renderer. */
    retained?: readonly NonNullable<
      IAutoMovieRenderTextureResidency["runtimeTextures"]
    >[number][];
  }

  /** The renderer object of {@link IReadMaterialTextureSourcesProps}. */
  export type IReadMaterialTextureSourcesPropsRenderer = {
    extensions: Pick<THREE.WebGLRenderer["extensions"], "has">;
  };

  /** One patch operation applied to the same caller-owned shader value. */
  export interface IShaderPatchApplication<Shader> {
    /** Update the shader in place after any earlier patches have run. */
    apply: (shader: Shader) => void;
  }

  /** Build one owned Three physical material for a canonical material record. */
  export function build(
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

  /** Register a material shader patch in stable key order. */
  export function addShaderPatch(
    material: THREE.Material,
    patch: IAutoMovieRenderMaterialShaderPatch,
  ): void {
    const patches: IAutoMovieRenderMaterialShaderPatch[] = [
      ...readMaterialShaderPatches(material).filter(
        (one: IAutoMovieRenderMaterialShaderPatch): boolean =>
          one.key !== patch.key,
      ),
      patch,
    ];
    material.userData.shaderPatches = patches;
    material.onBeforeCompile = (
      shader: THREE.WebGLProgramParametersWithUniforms,
    ): void => {
      AutoMovieRenderMaterial.applyShaderPatches(patches, shader);
    };
    material.customProgramCacheKey = (): string =>
      patches
        .map((one: IAutoMovieRenderMaterialShaderPatch): string => one.key)
        .join("+");
  }

  /** Apply shader patch operations in registration order. */
  export function applyShaderPatches<Shader>(
    patches: readonly IApplyMaterialShaderPatchesPatch<Shader>[],
    shader: Shader,
  ): void {
    for (const patch of patches) patch.apply(shader);
  }

  /**
   * Apply an admitted shot's practical surface cues to built prop instances.
   *
   * Before drawing a frame of the shot, call this with its shot-local seconds
   * in [0, duration). Resolve scene node ids to the distinct model objects
   * mounted for those placements, for example by keeping the results supplied
   * to buildScene. Resolve each model-scoped material id to a prepared,
   * geometry- compatible material for that node and part. The host can use
   * AutoMovieRenderMaterial.build with its existing texture resolver and
   * retains ownership of those materials and textures. An initial key can
   * select the part's original material by supplying that same reference.
   *
   * This updates only tracked parts. When reusing a mounted scene across shots,
   * restore its staged materials or author opening tracks for parts whose prior
   * shot changed their material.
   *
   * @throws {RangeError} The tracked shot sample is outside its local interval.
   * @throws {Error} A target has no distinct single-material mesh, or its
   *   selected variant is unavailable.
   */
  export function applyPracticalSurfaceMaterials(
    shot: IAutoMovieShot,
    seconds: number,
    resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined,
    resolveMaterial: (
      node: string,
      part: string,
      material: string,
    ) => THREE.Material | undefined,
  ): void {
    if (!shot.practicalSurfaces?.length) return;
    if (seconds < 0 || seconds >= shot.duration)
      throw new RangeError("Practical surface sample must be inside the shot");

    const assignments: Map<THREE.Mesh, THREE.Material> = new Map();
    for (const track of shot.practicalSurfaces) {
      const target: THREE.Object3D | undefined = resolveNode(
        track.node,
      )?.parts.get(track.part);
      if (
        target === undefined ||
        !AutoMovieRenderThreeKind.isMesh(target) ||
        !AutoMovieRenderThreeKind.isMaterial(target.material) ||
        assignments.has(target)
      )
        throw new Error(
          `Practical surface "${track.node}" part "${track.part}" has no distinct single-material mesh`,
        );

      const selected: string = AutoMovieEnginePractical.samplePracticalSurfaceTrackMaterial(
        track,
        seconds,
      );
      const material: THREE.Material | undefined = resolveMaterial(
        track.node,
        track.part,
        selected,
      );
      if (material === undefined)
        throw new Error(
          `Practical surface "${track.node}" part "${track.part}" has no prepared material "${selected}"`,
        );
      assignments.set(target, material);
    }

    for (const [target, material] of assignments) target.material = material;
  }

  /**
   * Neutral linear-gray rough dielectric used for a part without a material.
   * Caller owns this new material; no decoded texture or shader table is
   * acquired.
   */
  export function createDefault(): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.8, 0.8, 0.8),
      metalness: 0,
      roughness: 0.9,
    });
  }

  /**
   * Read actual implicit material and area-light lookup objects for one scope.
   * Shader factories publish the same Texture reference they bind. The area
   * pair follows WebGLLights' real extension choice without initializing
   * tables. Caller-retained rows belong to this same renderer, survive material
   * removal, and are dropped only after actual texture/context release. Current
   * scope use labels are replaced on each observation; obsolete rows remain
   * retained-only. Each row follows an actual Texture wrapper, not mutable
   * UUIDs. Distinct wrappers retain their own current upload keys; the engine
   * shares equivalent Source/key pairs. Reobserving one wrapper replaces its
   * old state, matching native cache-key reference retirement after upload.
   * This is a reachable current-state bound; a host requiring upload-transition
   * peak storage supplies the previous phase separately until that phase's
   * native release is observed. These are reachable-storage bounds, never a
   * claim of current GLuint count. No shader, texture state or GPU lifetime is
   * changed by the observation.
   */
  export function readMaterialTextureSources(
    props: AutoMovieRenderMaterial.IReadMaterialTextureSourcesProps,
  ): NonNullable<IAutoMovieRenderTextureResidency["runtimeTextures"]>[number][] {
    const rows: ObservedRuntimeSource[] = (props.retained ?? []).map(
      (row: RuntimeSource): ObservedRuntimeSource => ({
        ...row,
        residents: (row.residents ?? []).filter(
          (scope: string): boolean => scope !== props.scope,
        ),
      }),
    );
    const byTexture: Map<string, ObservedRuntimeSource> = new Map();
    const owners: Set<string> = new Set();
    const counts: Map<AutoMovieBuiltinTexturePurpose | undefined, number> =
      new Map();
    function key(
      purpose: AutoMovieBuiltinTexturePurpose | undefined,
      identity: string | undefined,
    ): string {
      return JSON.stringify([purpose, identity]);
    }
    for (const row of rows) {
      const identity: string = key(row.purpose, row.texture.textureIdentity);
      if (!byTexture.has(identity)) byTexture.set(identity, row);
      owners.add(row.owner);
      counts.set(row.purpose, (counts.get(row.purpose) ?? 0) + 1);
    }
    function observe(
      purpose: AutoMovieBuiltinTexturePurpose,
      value: THREE.Texture | null | undefined,
    ): void {
      if (value === null || value === undefined) return;
      const { asset: _asset, ...texture }: ReturnType<typeof AutoMovieRenderSceneTexture.readSource> =
        AutoMovieRenderSceneTexture.readSource(purpose, value);
      const identity: string = key(purpose, texture.textureIdentity);
      const previous: ObservedRuntimeSource | undefined = byTexture.get(
        identity,
      );
      if (previous !== undefined) {
        previous.residents = [...new Set([...previous.residents, props.scope])];
        previous.texture = texture;
      } else {
        let ordinal: number = counts.get(purpose) ?? 0;
        while (owners.has(`builtin:${purpose}:${ordinal}`)) ordinal++;
        const row: ObservedRuntimeSource = {
          owner: `builtin:${purpose}:${ordinal}`,
          purpose,
          texture,
          residents: [props.scope],
        };
        rows.push(row);
        byTexture.set(identity, row);
        owners.add(row.owner);
        counts.set(purpose, (counts.get(purpose) ?? 0) + 1);
      }
    }
    let area: boolean = false;
    let pbr: boolean = false;
    props.scene.traverse((object: THREE.Object3D): void => {
      if (AutoMovieRenderThreeKind.isRectAreaLight(object)) area = true;
      if (!AutoMovieRenderThreeKind.isDrawn(object)) return;
      for (const material of [object.material].flat()) {
        if (AutoMovieRenderThreeKind.isMeshStandardMaterial(material)) pbr = true;
        observe("subsurface-lut", material.userData.autoMovieSubsurfaceTexture);
        if (
          (AutoMovieRenderThreeKind.isMeshStandardMaterial(material) ||
            AutoMovieRenderThreeKind.isMeshPhongMaterial(material) ||
            AutoMovieRenderThreeKind.isMeshLambertMaterial(material) ||
            AutoMovieRenderThreeKind.isMeshToonMaterial(material)) &&
          material.normalMap === material.userData.autoMovieOverlayFlatNormal
        )
          observe(
            "overlay-flat-normal",
            material.userData.autoMovieOverlayFlatNormal,
          );
      }
    });
    if (area && pbr) {
      const float: boolean = props.renderer.extensions.has(
        "OES_texture_float_linear",
      );
      observe(
        "area-ltc-1",
        Reflect.get(THREE.UniformsLib, float ? "LTC_FLOAT_1" : "LTC_HALF_1"),
      );
      observe(
        "area-ltc-2",
        Reflect.get(THREE.UniformsLib, float ? "LTC_FLOAT_2" : "LTC_HALF_2"),
      );
    }
    return rows;
  }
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

interface IApplyMaterialShaderPatchesPatch<Shader> {
  apply: (shader: Shader) => void;
}

type RuntimeSource = NonNullable<
  IAutoMovieRenderTextureResidency["runtimeTextures"]
>[number];

/*
 * Returned rows always carry the current live-scope list, including an empty
 * list.
 */
type ObservedRuntimeSource = RuntimeSource & { residents: string[] };
