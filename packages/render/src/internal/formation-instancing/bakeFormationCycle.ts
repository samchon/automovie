import {
  AutoMovieCompiler,
  type IAutoMovieCompilerMotion,
} from "@automovie/compiler";
import {
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryProductionModelOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFormationPoseTake,
  IAutoMovieResult,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBakeFormationCycleProps } from "../../scene/formation/IAutoMovieRenderBakeFormationCycleProps";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { prepareApplyPose } from "../skeletal-pose/prepareApplyPose";
import { FORMATION_CYCLE_SAMPLES } from "./FORMATION_CYCLE_SAMPLES";
import type { IFormationCycleSource } from "./IFormationCycleSource";
import { prepareFormationMotion } from "./prepareFormationMotion";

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
 * cycle) and the periods of compiled motions (`motions`) or, without either, come from {@link gaitMotion}, whose keyframe `i` of
 * `samples` sits exactly at cycle position `i / samples`. The loop-closing
 * duplicate is omitted because texture playback wraps the last column to the
 * first. This bake uses the pose writer from {@link prepareApplyPose}, as
 * named performers do, with default joint axes and no clinical rest
 * frames; a caller using different explicit axes/rest frames may therefore
 * obtain a different attitude at the same phase.
 *
 * The table is a sampled Float32 affine approximation, not an exact
 * continuous rigid rotation or a proof of no-slip foot contact. The stride of
 * a motion is the way of its root. That of poses without a declared one uses the
 * existing lowest-part trajectory heuristic. Returned take textures
 * transfer to the representation owner; a later take's refusal retires
 * earlier textures.
 */
export function bakeFormationCycle(
  input: IAutoMovieRenderBakeFormationCycleProps,
): IAutoMovieResult<IAutoMovieRenderFormationCycle | null, IAutoMovieConstraintError> {
  const { skeleton }: { readonly skeleton: IAutoMovieSkeleton | null } = input.model;
  const { motions = [] }: IAutoMovieRenderBakeFormationCycleProps = input;
  if (skeleton === null && motions.length === 0)
    return { success: true, value: null };

  // The cycles to bake: the given pose tables, or each gait of the model synthesised at even phases.
  const samples: number =
    input.takes?.find(({ poses }) => poses.length > 0)?.poses.length ??
    input.samples ??
    FORMATION_CYCLE_SAMPLES;
  const errors: IAutoMovieConstraintError[] = [];
  const generated: IAutoMovieFormationPoseTake[] = [];
  if (input.takes === undefined && motions.length === 0 && skeleton !== null) {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      for (
        const gait of
        AutoMovieGeometryProductionModelOperations.modelGaits(input.model)
      ) {
        const result: ReturnType<IAutoMovieCompilerMotion["author"]["gait"]> =
          compiler.motion.author.gait(skeleton.id, gait, samples);
        if (result.success) generated.push(result.value);
        else for (const finding of result.errors)
          errors.push({
            domain: "constraint", kind: "range", severity: "error",
            path: finding.path, value: finding.value, expected: finding.expected,
            reason: finding.reason, fix: finding.fix,
          });
      }
    } finally {
      compiler.close();
    }
  }
  const candidates: readonly IAutoMovieFormationPoseTake[] = skeleton === null
    ? []
    : (input.takes ?? generated);
  const names: Set<string> = new Set();
  const repeated: Set<string> = new Set();
  const sources: IFormationCycleSource[] = [];
  for (const [index, take] of candidates.entries()) {
    if (names.has(take.gait)) {
      repeated.add(take.gait);
      errors.push({
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: `$input.takes[${index}].gait`,
        value: take.gait,
        expected: "A unique gait name",
        reason: `bakeFormationCycle: gait "${take.gait}" is declared more than once`,
        fix: "Keep one take for each gait name.",
      });
    }
    names.add(take.gait);
    if (samples < 1 || take.poses.length !== samples)
      errors.push({
        domain: "constraint", kind: "range", severity: "error",
        path: input.takes === undefined ? "$input.samples" : `$input.takes[${index}].poses`,
        value: take.poses.length,
        expected: `The common positive pose count of ${samples}`,
        reason: "bakeFormationCycle: every pose take holds the same positive count of poses",
        fix: "Sample the take at the same number of cycle phases as the admitted takes.",
      });
    const periodValid: boolean = take.periodSeconds > 0;
    const strideValid: boolean =
      take.strideMeters === undefined || take.strideMeters >= 0;
    if (!periodValid)
      errors.push({
        domain: "constraint", kind: "range", severity: "error",
        path: `$input.takes[${index}].periodSeconds`, value: take.periodSeconds,
        expected: "A positive cycle duration in seconds",
        reason: `bakeFormationCycle: gait "${take.gait}" needs a positive cycle period`,
        fix: "Supply the positive duration represented by the take.",
      });
    if (!strideValid)
      errors.push({
        domain: "constraint", kind: "range", severity: "error",
        path: `$input.takes[${index}].strideMeters`, value: take.strideMeters,
        expected: "A nonnegative distance in metres",
        reason: `bakeFormationCycle: gait "${take.gait}" has an invalid stride`,
        fix: "Use zero for a stationary cycle or omit the stride to estimate it.",
      });
    if (
      samples > 0 &&
      take.poses.length === samples &&
      periodValid &&
      strideValid
    )
      sources.push({ ...take, place: (sample): void => void placePose!(take.poses[sample]!) });
  }
  const placePose: ReturnType<typeof prepareApplyPose> | null = skeleton === null || candidates.length === 0
    ? null
    : prepareApplyPose(input.built, skeleton);
  const rest: THREE.Matrix4[] = input.parts.map(
    ({ matrixWorld }): THREE.Matrix4 => matrixWorld.clone().invert(),
  );
  // Each motion is bound to the model at rest, so all of them before any is written.
  const still: readonly Pick<THREE.Object3D, "position" | "quaternion">[] = motions.length === 0 ? [] : listNodes(input.built.object)
    .map(({ position, quaternion }) => ({ position: position.clone(), quaternion: quaternion.clone() }));
  for (const [index, motion] of motions.entries()) {
    const path: string = `$input.motions[${index}]`;
    if (names.has(motion.name)) {
      repeated.add(motion.name);
      errors.push({
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: `${path}.name`,
        value: motion.name,
        expected: "A unique name",
        reason: `The motion "${motion.name}" of a crowd is given more than once`,
        fix: "Keep one motion for each name.",
      });
    }
    names.add(motion.name);
    if (motion.interval.end <= motion.interval.start || samples < 1) {
      errors.push({
        domain: "constraint",
        kind: "range",
        severity: "error",
        path: `${path}.interval`,
        value: motion.interval,
        expected: "A period longer than zero seconds",
        reason: `The motion "${motion.name}" of a crowd has no period to repeat`,
        fix: "Give the interval of one whole repetition.",
      });
      continue;
    }
    sources.push(
      prepareFormationMotion(
        input.built,
        input.parts,
        motion,
        samples,
        `${path}.interval`,
        (error): void => void errors.push(error),
      ),
    );
    for (const [i, node] of listNodes(input.built.object).entries()) {
      node.position.copy(still[i]!.position);
      node.quaternion.copy(still[i]!.quaternion);
      if (!node.matrixAutoUpdate) node.updateMatrix();
    }
    input.built.object.updateMatrixWorld(true);
  }
  const admitted: IFormationCycleSource[] = repeated.size === 0
    ? sources
    : sources.filter(({ gait }): boolean => !repeated.has(gait));
  if (admitted.length === 0)
    return errors.length === 0 ? { success: true, value: null } : { success: false, value: null, errors };
  // The point of a part that can meet the ground: the bottom of its own box,
  // in its own space, so the bake follows the surface a foot stands on rather
  // than the pivot it swings about.
  const soles = admitted.some((take) => take.strideMeters === undefined) ? input.parts.map(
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
  ) : [];
  const takes: IAutoMovieRenderFormationCycleTake[] = constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): {
      gait: string;
      strideMeters: number;
      periodSeconds: number;
      matrices: Float32Array<ArrayBuffer>;
      texture: THREE.DataTexture;
    }[] =>
      admitted.map(
        (
          take: IFormationCycleSource,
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
          const tracks = take.strideMeters === undefined ? input.parts.map(
            (): THREE.Vector3[] => [],
          ) : undefined;
          const posed: THREE.Matrix4 = new THREE.Matrix4();
          const parts: typeof input.parts = input.parts;
          const partCount: number = parts.length;
          const rowStride: number = samples * 4;
          const partStride: number = 3 * rowStride;
          for (let sample: number = 0; sample < samples; ++sample) {
            take.place(sample);
            input.built.object.updateMatrixWorld(true);
            const sampleOffset: number = sample * 4;
            for (let index: number = 0; index < partCount; ++index) {
              const part = parts[index]!;
              const elements: THREE.Matrix4Tuple = posed.multiplyMatrices(
                part.matrixWorld,
                rest[index]!,
              ).elements;
              const r0: number = index * partStride + sampleOffset;
              const r1: number = r0 + rowStride;
              const r2: number = r1 + rowStride;
              matrices[r0] = elements[0];
              matrices[r0 + 1] = elements[4];
              matrices[r0 + 2] = elements[8];
              matrices[r0 + 3] = elements[12];
              matrices[r1] = elements[1];
              matrices[r1 + 1] = elements[5];
              matrices[r1 + 2] = elements[9];
              matrices[r1 + 3] = elements[13];
              matrices[r2] = elements[2];
              matrices[r2 + 1] = elements[6];
              matrices[r2 + 2] = elements[10];
              matrices[r2 + 3] = elements[14];
              if (tracks !== undefined)
                tracks[index]!.push(
                  soles[index]!.clone().applyMatrix4(part.matrixWorld),
                );
            }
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
            strideMeters: take.strideMeters ?? AutoMovieGeometryPopulationFormation.formationCycleStride(tracks!),
            periodSeconds: take.periodSeconds,
            matrices,
            texture,
          };
        },
      ),
  );
  const fallback: IAutoMovieRenderFormationCycleTake = takes[0]!;
  const value: IAutoMovieRenderFormationCycle = {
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
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** Every node of a model, always in one order. */
function listNodes(object: THREE.Object3D): readonly THREE.Object3D[] {
  const nodes: THREE.Object3D[] = [];
  object.traverse((node): void => void nodes.push(node));
  return nodes;
}
