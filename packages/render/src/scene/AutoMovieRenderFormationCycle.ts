import {
  AutoMovieEngineModel,
  AutoMovieEngineMotionClip,
  AutoMovieEnginePopulationFormation,
} from "@automovie/engine";
import type {
  IAutoMovieFormationCadenceSegment,
  IAutoMovieFormationPoseTake,
  IAutoMovieGait,
  IAutoMovieKeyframe,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderFormationCyclePatchKey } from "./AutoMovieRenderFormationCyclePatchKey";
import { AutoMovieRenderFormationCycleSamples } from "./AutoMovieRenderFormationCycleSamples";
import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderBakeFormationCycleProps } from "./IAutoMovieRenderBakeFormationCycleProps";
import type { IAutoMovieRenderFormationCadence } from "./IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycle } from "./IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "./IAutoMovieRenderFormationCycleTake";
import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import { formationCycleCadence } from "../internal/formation-instancing/formationCycleCadence";
import { formationCycleStride } from "../internal/formation-instancing/formationCycleStride";
import { prepareFormationCadenceSegment } from "../internal/formation-instancing/prepareFormationCadenceSegment";
import { prepareApplyPose } from "../internal/skeletal-pose/prepareApplyPose";

// A member's own radius comes out of the instance matrix it already carries,
// which is stated relative to the unit's origin: the pivot a turning cue turns
// the unit about. So the ground a turn covers is per member without a byte of
// per-member storage. A material drawn outside an instanced batch has no
// member to be, and stands at the pivot.
const CYCLE_PARS: string = `
uniform sampler2D automovieCycleTexture;
uniform float automovieCycleSamples;
uniform float automovieCycleRows;
uniform float automovieCycleAdvance;
uniform float automovieCycleTurn;
attribute float automoviePhase;
attribute float automoviePart;

mat4 automovieCycleSampleAt(const in float column, const in float part) {
  float u = (column + 0.5) / automovieCycleSamples;
  float row = part * 3.0;
  vec4 a = texture2D(automovieCycleTexture, vec2(u, (row + 0.5) / automovieCycleRows));
  vec4 b = texture2D(automovieCycleTexture, vec2(u, (row + 1.5) / automovieCycleRows));
  vec4 c = texture2D(automovieCycleTexture, vec2(u, (row + 2.5) / automovieCycleRows));
  return mat4(
    a.x, b.x, c.x, 0.0,
    a.y, b.y, c.y, 0.0,
    a.z, b.z, c.z, 0.0,
    a.w, b.w, c.w, 1.0
  );
}

float automovieCycleRadius() {
  #ifdef USE_INSTANCING
    return length(instanceMatrix[3].xz);
  #else
    return 0.0;
  #endif
}

mat4 automovieCycleMatrix() {
  float scaled =
    fract(
      automoviePhase +
      automovieCycleAdvance +
      automovieCycleRadius() * automovieCycleTurn
    ) * automovieCycleSamples;
  float first = floor(scaled);
  float blend = scaled - first;
  return automovieCycleSampleAt(first, automoviePart) * (1.0 - blend) +
    automovieCycleSampleAt(mod(first + 1.0, automovieCycleSamples), automoviePart) *
      blend;
}
`;

const CYCLE_NORMAL: string = `
objectNormal = mat3(automovieCycleMatrix()) * objectNormal;
`;

const CYCLE_POSITION: string = `
transformed = (automovieCycleMatrix() * vec4(transformed, 1.0)).xyz;
`;

/** Public operations for Auto Movie Render Formation Cycle. */
export namespace AutoMovieRenderFormationCycle {
  /** Owned depth and distance projections for one cycle tier and its palette. */
  export type IShadowMaterials = {
    /** Depth projection used by directional and spot shadow maps. */
    depth: THREE.MeshDepthMaterial;
    /** Distance projection used by point light shadow maps. */
    distance: THREE.MeshDistanceMaterial;
    /**
     * Select the palette identity before drawing with the corresponding
     * material.
     */
    beforeDraw: (
      /** Shadow material selected for this draw. */
      material: THREE.Material,
      /** Beauty material represented by the geometry group. */
      paletteMaterial: THREE.Material,
    ) => void;
    /** Dispose both owned projection materials through resource retirement. */
    dispose: () => void;
  };

  /** Create this cycle tier's owned shadow projections and palette selector. */
  export function createFormationCycleShadowMaterials(
    cycle: IAutoMovieRenderFormationCycle,
    palette: readonly THREE.Material[],
  ): ICreateFormationCycleShadowMaterialsResult {
    /*
     * Own the two shadow projections of one tier's already-resolved cycle.
     *
     * Three copies the current beauty group's alpha, side, clipping and
     * displacement properties into a custom shadow material before each shadow
     * draw. Unlike its default shadow materials, custom materials bypass its
     * per-group variant cache. A program identity per owned palette material
     * isolates uniform uploads between groups even when their shader features
     * match. Notify the supported material update boundary after that copy to
     * select that group's cached program. The uniform cells and instance attributes
     * remain the same ones beauty reads. Repeated palette references share that
     * identity, and temporary structural overrides do not create new identities in
     * the tier's program cache.
     */
    return AutoMovieRenderSceneResource.constructOwnedResources(
      (
        own: <Resource extends { dispose(): void }>(
          resource: Resource,
        ) => Resource,
      ): {
        depth: THREE.MeshDepthMaterial;
        distance: THREE.MeshDistanceMaterial;
        beforeDraw: (
          material: THREE.Material,
          paletteMaterial: THREE.Material,
        ) => void;
        dispose: () => void;
      } => {
        const depth: THREE.MeshDepthMaterial = own(new THREE.MeshDepthMaterial());
        const distance: THREE.MeshDistanceMaterial = own(
          new THREE.MeshDistanceMaterial(),
        );
        AutoMovieRenderFormationCycle.applyFormationCycleMaterial(depth, cycle);
        AutoMovieRenderFormationCycle.applyFormationCycleMaterial(distance, cycle);
        const cycleProgramKey: string = depth.customProgramCacheKey();
        // Local ordinals let another LOD reuse the same shader program while its
        // distinct material object still owns its own table and uniform uploads.
        const identities: Map<
          THREE.Material<THREE.MaterialEventMap>,
          number
        > = new Map(
          [...new Set(palette)].map(
            (
              material: THREE.Material<THREE.MaterialEventMap>,
              index: number,
            ): readonly [THREE.Material<THREE.MaterialEventMap>, number] =>
              [material, index] as const,
          ),
        );
        let paletteIdentity: number = 0;
        function programKey(): string {
          return `${cycleProgramKey}:shadow-palette:${paletteIdentity}`;
        }
        depth.customProgramCacheKey = programKey;
        distance.customProgramCacheKey = programKey;
        return {
          depth,
          distance,
          beforeDraw: (
            material: THREE.Material,
            paletteMaterial: THREE.Material,
          ): void => {
            paletteIdentity = identities.get(paletteMaterial)!;
            material.needsUpdate = true;
          },
          dispose: (): void => {
            AutoMovieRenderSceneResource.reportRetirement([
              (): void => depth.dispose(),
              (): void => distance.dispose(),
            ]);
          },
        };
      },
    );
  }

  /**
   * The cycle a runtime model performs by default, or null when it performs
   * none.
   *
   * A gait is declarative profile data ({@link IAutoMovieGait}): per-limb phase,
   * duty and amplitude, the same rows the engine synthesises a named
   * performer's locomotion from. The first declared one is what a unit performs
   * until a cue calls for another.
   *
   * Returns null only when no profile declares gaits. This lookup does not
   * check for a skeleton; bakeFormationCycle owns whether that model can be
   * animated. The returned gait remains borrowed from the first nonempty
   * profile list.
   */
  export function formationCycleGait(
    model: IAutoMovieModel,
  ): IAutoMovieGait | null {
    return AutoMovieEngineModel.gaits(model)[0] ?? null;
  }

  /**
   * Bake one runtime model's whole repertoire into rigid part-matrix tables.
   *
   * `built` must already be at rest with its world matrices current, because
   * the merged instance geometry was baked from exactly those rest matrices:
   * what is stored per sample is `posed * rest⁻¹`, the transform that carries a
   * rest-space vertex to where the cycle puts it. The object is left at the
   * last sampled pose; callers extract geometry before baking, never after.
   *
   * The poses are the given pose takes
   * (`IAutoMovieRenderBakeFormationCycleProps.takes`, a performed member's
   * cycle) or, without them, come from {@link gaitMotion}, whose keyframe `i` of
   * `samples` sits exactly at cycle position `i / samples`. The loop-closing
   * duplicate is omitted because texture playback wraps the last column to the
   * first. This bake uses the pose writer from {@link prepareApplyPose}, as
   * named performers do, with default joint axes and no clinical rest
   * frames; a caller using different explicit axes/rest frames may therefore
   * obtain a different attitude at the same phase.
   *
   * The table is a sampled Float32 affine approximation, not an exact
   * continuous rigid rotation or a proof of no-slip foot contact. Its stride
   * uses the existing lowest-part trajectory heuristic. Returned take textures
   * transfer to the representation owner; a later take's refusal retires
   * earlier textures.
   */
  export function bakeFormationCycle(
    input: IAutoMovieRenderBakeFormationCycleProps,
  ): IAutoMovieRenderFormationCycle | null {
    const skeleton: IAutoMovieSkeleton | null = input.model.skeleton;
    if (skeleton === null) return null;

    // The cycles to bake: the given pose tables, or each gait of the model synthesised at even phases.
    const samples: number =
      input.takes?.[0]?.poses.length ??
      input.samples ??
      AutoMovieRenderFormationCycleSamples;
    const sources: readonly IAutoMovieFormationPoseTake[] =
      input.takes ??
      AutoMovieEngineModel.gaits(input.model).map(
        (gait: IAutoMovieGait): IAutoMovieFormationPoseTake => ({
          gait: gait.name,
          periodSeconds: gait.period,
          poses: AutoMovieEngineMotionClip.prepareGaitMotion(
            skeleton.id,
            gait,
            samples,
          )(`${input.model.id}:${gait.name}`)
            .keyframes.slice(0, samples)
            .map((k: IAutoMovieKeyframe): IAutoMoviePose => k.pose),
        }),
      );
    if (sources.length === 0) return null;
    if (
      sources.some(
        (t: IAutoMovieFormationPoseTake): boolean =>
          t.poses.length !== samples || samples < 1,
      )
    )
      throw new Error(
        "bakeFormationCycle: every pose take holds the same positive count of poses",
      );
    const rest: THREE.Matrix4[] = input.parts.map(
      (
        part: THREE.Mesh<
          THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          >,
          | THREE.Material<THREE.MaterialEventMap>
          | THREE.Material<THREE.MaterialEventMap>[],
          THREE.Object3DEventMap
        >,
      ): THREE.Matrix4 => part.matrixWorld.clone().invert(),
    );
    // The point of a part that can meet the ground: the bottom of its own box,
    // in its own space, so the bake follows the surface a foot stands on rather
    // than the pivot it swings about.
    const soles: THREE.Vector3[] = input.parts.map(
      (
        part: THREE.Mesh<
          THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          >,
          | THREE.Material<THREE.MaterialEventMap>
          | THREE.Material<THREE.MaterialEventMap>[],
          THREE.Object3DEventMap
        >,
      ): THREE.Vector3 => {
        part.geometry.computeBoundingBox();
        const box: THREE.Box3 = part.geometry.boundingBox!;
        return new THREE.Vector3(
          (box.min.x + box.max.x) / 2,
          box.min.y,
          (box.min.z + box.max.z) / 2,
        );
      },
    );
    const placePose = prepareApplyPose(input.built, skeleton);
    const takes: IAutoMovieRenderFormationCycleTake[] = AutoMovieRenderSceneResource.constructOwnedResources(
      (
        own: <Resource extends { dispose(): void }>(
          resource: Resource,
        ) => Resource,
      ): {
        gait: string;
        strideMeters: number;
        periodSeconds: number;
        matrices: Float32Array<ArrayBuffer>;
        texture: THREE.DataTexture;
      }[] =>
        sources.map(
          (
            take: IAutoMovieFormationPoseTake,
          ): {
            gait: string;
            strideMeters: number;
            periodSeconds: number;
            matrices: Float32Array<ArrayBuffer>;
            texture: THREE.DataTexture;
          } => {
            const matrices: Float32Array<ArrayBuffer> = new Float32Array(
              input.parts.length * 3 * samples * 4,
            );
            const tracks: THREE.Vector3[][] = input.parts.map(
              (): THREE.Vector3[] => [],
            );
            const posed: THREE.Matrix4 = new THREE.Matrix4();
            for (let sample: number = 0; sample < samples; ++sample) {
              placePose(take.poses[sample]!);
              input.built.object.updateMatrixWorld(true);
              input.parts.forEach(
                (
                  part: THREE.Mesh<
                    THREE.BufferGeometry<
                      THREE.NormalBufferAttributes,
                      THREE.BufferGeometryEventMap
                    >,
                    | THREE.Material<THREE.MaterialEventMap>
                    | THREE.Material<THREE.MaterialEventMap>[],
                    THREE.Object3DEventMap
                  >,
                  index: number,
                ): void => {
                  const elements: THREE.Matrix4Tuple = posed.multiplyMatrices(
                    part.matrixWorld,
                    rest[index]!,
                  ).elements;
                  for (let row: number = 0; row < 3; ++row)
                    for (let column: number = 0; column < 4; ++column)
                      matrices[
                        ((index * 3 + row) * samples + sample) * 4 + column
                      ] = elements[column * 4 + row]!;
                  tracks[index]!.push(
                    soles[index]!.clone().applyMatrix4(part.matrixWorld),
                  );
                },
              );
            }
            const texture: THREE.DataTexture = own(
              new THREE.DataTexture(
                matrices,
                samples,
                input.parts.length * 3,
                THREE.RGBAFormat,
                THREE.FloatType,
              ),
            );
            // Nearest sampling on purpose: linear filtering of 32-bit float textures is
            // an optional extension, and the two-step blend the shader performs itself
            // is the same arithmetic with none of the capability risk.
            texture.minFilter = THREE.NearestFilter;
            texture.magFilter = THREE.NearestFilter;
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.generateMipmaps = false;
            texture.colorSpace = THREE.NoColorSpace;
            texture.needsUpdate = true;
            return {
              gait: take.gait,
              strideMeters: take.strideMeters ?? formationCycleStride(tracks),
              periodSeconds: take.periodSeconds,
              matrices,
              texture,
            };
          },
        ),
    );
    const fallback: IAutoMovieRenderFormationCycleTake = takes[0]!;
    return {
      samples,
      names: input.parts.map(
        (
          part: THREE.Mesh<
            THREE.BufferGeometry<
              THREE.NormalBufferAttributes,
              THREE.BufferGeometryEventMap
            >,
            | THREE.Material<THREE.MaterialEventMap>
            | THREE.Material<THREE.MaterialEventMap>[],
            THREE.Object3DEventMap
          >,
        ): string => part.name,
      ),
      takes: new Map(
        takes.map(
          (
            take: IAutoMovieRenderFormationCycleTake,
          ): readonly [string, IAutoMovieRenderFormationCycleTake] =>
            [take.gait, take] as const,
        ),
      ),
      fallback,
      active: fallback,
      uniforms: {
        automovieCycleTexture: { value: fallback.texture },
        automovieCycleSamples: { value: samples },
        automovieCycleRows: { value: input.parts.length * 3 },
        automovieCycleAdvance: { value: 0 },
        automovieCycleTurn: { value: 0 },
      },
    };
  }

  /**
   * Write one unit's current cadence into the cells its materials read.
   *
   * Cadence integration selects a take and absolute advance/turn, then writes
   * two float cells and one texture cell per tier without per-member mutation.
   * This describes cadence uniforms only; culling, instance transforms and
   * draws remain additional work, and final pixels also depend on host scene
   * state.
   */
  export function applyFormationCycleCadence(
    cycle: IAutoMovieRenderFormationCycle,
    segments: readonly IAutoMovieFormationCadenceSegment[],
  ): IAutoMovieRenderFormationCadence {
    return writeFormationCycleCadence(
      cycle,
      formationCycleCadence(cycle, segments),
    );
  }

  /** Prepare this tier's completed cadence history and its live uniform write. */
  export function prepareApplyFormationCycleCadence(
    cycle: IAutoMovieRenderFormationCycle,
    segments: AutoMovieEnginePopulationFormation.IFormationCadenceReader,
  ): (t: number) => void {
    const read = segments.prepareFold(
      { take: cycle.fallback, advance: 0, turn: 0 },
      prepareFormationCadenceSegment(cycle),
    );
    return (t) => {
      writeFormationCycleCadence(cycle, read(t));
    };
  }

  /**
   * Read the cycle bound by the Viewer formation owner, or null when absent.
   * The metadata is an internal typed handoff; arbitrary foreign userData
   * values are not structurally admitted by this lookup.
   */
  export function formationCycleOf(
    object: THREE.Object3D,
  ): IAutoMovieRenderFormationCycle | null {
    const cycle: IAutoMovieRenderFormationCycle | undefined =
      object.userData.automovieFormationCycle;
    return cycle ?? null;
  }

  /**
   * Teach one material to place its vertices at each member's own cycle
   * position.
   *
   * Injection rather than a bespoke material, because a formation is drawn by
   * more than one material over a shot's life: the lit beauty material, and the
   * shadow depth/distance materials and depth, normal, mask and outline
   * overrides a guide pass swaps in. A pass that kept the rest pose while
   * beauty marched would make a review frame describe a film that does not
   * exist, so every one of them goes through here.
   *
   * The transform is applied in model space, before three's own instancing step
   * consumes `transformed`, so the member is posed and then placed rather than
   * the other way round. Normals are rotated by the same matrix, which keeps
   * the shading and the silhouette shells honest about the moving surface.
   *
   * The bake stores affine part transforms in three Float32 texture rows.
   * Shader interpolation blends adjacent matrices, so rotations are
   * approximated and can lose orthogonality between samples. The injection is
   * the material's shader patch `automovie-formation-cycle`, composed with its
   * other patches; applying it again, with this cycle or another, replaces it
   * rather than injecting twice.
   */
  export function applyFormationCycleMaterial(
    material: THREE.Material,
    cycle: IAutoMovieRenderFormationCycle,
  ): void {
    AutoMovieRenderMaterial.addShaderPatch(material, {
      key: AutoMovieRenderFormationCyclePatchKey,
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        Object.assign(shader.uniforms, cycle.uniforms);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>\n${CYCLE_PARS}`)
          .replace(
            "#include <beginnormal_vertex>",
            `#include <beginnormal_vertex>\n${CYCLE_NORMAL}`,
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>\n${CYCLE_POSITION}`,
          );
      },
    });
    // The patch's key enters the program cache key: without it three would hand
    // this material the program it already compiled for the same material class
    // without the injection, and the crowd would freeze for reasons invisible in
    // the source.
    material.needsUpdate = true;
  }

  function writeFormationCycleCadence(
    cycle: IAutoMovieRenderFormationCycle,
    cadence: IAutoMovieRenderFormationCadence,
  ): IAutoMovieRenderFormationCadence {
    cycle.active = cadence.take;
    cycle.uniforms.automovieCycleTexture.value = cadence.take.texture;
    cycle.uniforms.automovieCycleAdvance.value = cadence.advance;
    cycle.uniforms.automovieCycleTurn.value = cadence.turn;
    return cadence;
  }
}

interface ICreateFormationCycleShadowMaterialsResult {
  depth: THREE.MeshDepthMaterial;
  distance: THREE.MeshDistanceMaterial;
  beforeDraw: (
    material: THREE.Material,
    paletteMaterial: THREE.Material,
  ) => void;
  dispose: () => void;
}
