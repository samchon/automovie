import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBakeFormationClipProps } from "../../scene/formation/IAutoMovieRenderBakeFormationClipProps";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { FORMATION_CYCLE_SAMPLES } from "./FORMATION_CYCLE_SAMPLES";
import type { ICycleRow } from "./ICycleRow";
import type { IFormationClipBone } from "./IFormationClipBone";
import type { IFormationClipSource } from "./IFormationClipSource";
import { listCycleBones } from "./listCycleBones";
import { listCycleRows } from "./listCycleRows";
import { prepareFormationMotion } from "./prepareFormationMotion";

/**
 * Bake periods of compiled motions into tables of the matrices that carry the
 * vertices: one for each rigid part and one for each joint of a skin.
 *
 * `built` must be at rest with its world matrices current, because the merged
 * geometry was baked from these rest matrices. What is stored per sample is the
 * transform that carries a vertex at rest to where the motion puts it. The
 * object is left at the last sample, so extract geometry before baking.
 *
 * The sample that closes the loop is left out, because playback wraps the last
 * column to the first. A motion that is played once keeps the sample at its end.
 * Each motion has its own number of samples. The table holds even samples and the picture blends
 * between two of them, so a turn between two samples is not exact.
 *
 * A motion that cannot be used is named by an error beside the cycles of the
 * others. The value is null where nothing is left to repeat. The textures belong
 * to the caller. A failure on the way retires those that were made.
 */
export function bakeFormationClip({
  built,
  parts,
  motions = [],
  samples: shared = FORMATION_CYCLE_SAMPLES,
}: IAutoMovieRenderBakeFormationClipProps): IAutoMovieResult<
  IAutoMovieRenderFormationClip | null,
  IAutoMovieConstraintError
> {
  const errors: IAutoMovieConstraintError[] = [];
  const sources: IFormationClipSource[] = [];
  const names: Set<string> = new Set();
  const repeated: Set<string> = new Set();
  const { rows, joints }: { readonly rows: readonly ICycleRow[]; readonly joints: readonly (number | null)[] } = listCycleRows(
    parts,
  );
  const bones: readonly IFormationClipBone[] = listCycleBones(
    built.object,
    parts,
    joints,
  );
  // Each motion is bound to the model at rest, so all of them before any is written.
  const nodes: THREE.Object3D[] = [];
  built.object.traverse((node): void => void nodes.push(node));
  const still: readonly Pick<THREE.Object3D, "position" | "quaternion">[] =
    nodes.map(({ position, quaternion }) => ({
      position: position.clone(),
      quaternion: quaternion.clone(),
    }));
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
    const samples: number = motion.samples ?? shared;
    const least: number = motion.once ? 2 : 1;
    if (!Number.isSafeInteger(samples) || samples < least) {
      errors.push({
        domain: "constraint",
        kind: "range",
        severity: "error",
        path: motion.samples === undefined
          ? "$input.samples"
          : `${path}.samples`,
        value: samples,
        expected: `A whole number of at least ${least}`,
        reason: `The motion "${motion.name}" of a crowd cannot be baked at ${samples} samples`,
        fix: "State more samples, or leave the number out.",
      });
      continue;
    }
    if (motion.interval.end <= motion.interval.start) {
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
        built,
        parts,
        motion,
        samples,
        `${path}.interval`,
        (error): void => void errors.push(error),
      ),
    );
    for (const [i, node] of nodes.entries()) {
      node.position.copy(still[i]!.position);
      node.quaternion.copy(still[i]!.quaternion);
      if (!node.matrixAutoUpdate) node.updateMatrix();
    }
    built.object.updateMatrixWorld(true);
  }
  const admitted: readonly IFormationClipSource[] = sources.filter(
    ({ motion }): boolean => !repeated.has(motion),
  );
  if (admitted.length === 0)
    return errors.length === 0
      ? { success: true, value: null }
      : { success: false, value: null, errors };
  const takes: readonly IAutoMovieRenderFormationClipTake[] =
    constructOwnedSceneResources(
      (
        own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
      ): readonly IAutoMovieRenderFormationClipTake[] =>
        admitted.map(
          ({
            motion,
            samples,
            once,
            strideMeters,
            periodSeconds,
            place,
          }): IAutoMovieRenderFormationClipTake => {
            const matrices: Float32Array<ArrayBuffer> = new Float32Array(
              rows.length * 3 * samples * 4,
            );
            const posed: THREE.Matrix4 = new THREE.Matrix4();
            for (let sample: number = 0; sample < samples; ++sample) {
              place(sample);
              built.object.updateMatrixWorld(true);
              for (const [index, { read }] of rows.entries()) {
                const { elements }: THREE.Matrix4 = read(posed);
                for (let row: number = 0; row < 3; ++row)
                  for (let column: number = 0; column < 4; ++column)
                    matrices[
                      ((index * 3 + row) * samples + sample) * 4 + column
                    ] = elements[column * 4 + row]!;
              }
            }
            const texture: THREE.DataTexture = own(
              new THREE.DataTexture(
                matrices,
                samples,
                rows.length * 3,
                THREE.RGBAFormat,
                THREE.FloatType,
              ),
            );
            // Linear filtering of 32-bit float textures is an optional extension, so
            // the shader blends two samples itself.
            texture.minFilter = THREE.NearestFilter;
            texture.magFilter = THREE.NearestFilter;
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.generateMipmaps = false;
            texture.colorSpace = THREE.NoColorSpace;
            texture.needsUpdate = true;
            return { motion, samples, once, strideMeters, periodSeconds, matrices, texture };
          },
        ),
    );
  const fallback: IAutoMovieRenderFormationClipTake = takes[0]!;
  const value: IAutoMovieRenderFormationClip = {
    names: rows.map(({ name }): string => name),
    takes: new Map(
      takes.map((take): readonly [string, IAutoMovieRenderFormationClipTake] => [
        take.motion,
        take,
      ]),
    ),
    fallback,
    active: fallback,
    uniforms: {
      automovieCycleTexture: { value: fallback.texture },
      automovieCycleSamples: { value: fallback.samples },
      automovieCycleOnce: { value: fallback.once ? 1 : 0 },
      automovieCycleRows: { value: rows.length * 3 },
      automovieCycleAdvance: { value: 0 },
      automovieCycleTurn: { value: 0 },
    },
    ...(bones.length > 0
      ? {
          bones: Object.freeze(
            bones.map(
              (bone: IFormationClipBone): IFormationClipBone =>
                Object.freeze({
                  parent: bone.parent,
                  child: bone.child,
                  from: Object.freeze([bone.from[0], bone.from[1], bone.from[2]] as const),
                  to: Object.freeze([bone.to[0], bone.to[1], bone.to[2]] as const),
                }),
            ),
          ),
        }
      : {}),
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
