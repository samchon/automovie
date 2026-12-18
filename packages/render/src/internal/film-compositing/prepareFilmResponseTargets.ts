import { AutoMovieCoreFilmResponse } from "@automovie/core";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { allocateFilmTargets } from "./allocateFilmTargets";
import { filmCurveIndex } from "./filmCurveIndex";
import { releaseFilmResponseTargets } from "./releaseFilmResponseTargets";

/**
 * Size the response stage's targets to the raster and set the final pass's
 * uniforms from the optics: the targets' textures, the response matrix, the
 * curve, the glare strength and level weights, and the grade when there is
 * one.
 *
 * Targets only grow within a raster: the first second that glares adds the
 * glare targets, which stay until the raster changes. Until then the final
 * pass's glare samplers read the stage's blank texture.
 */
export function prepareFilmResponseTargets(
  stage: IFilmResponseStage,
  width: number,
  height: number,
  optics: IAutoMovieFilmOptics,
): IFilmTargets {
  const glare: boolean = (optics.glare?.strength ?? 0) > 0;
  if (
    stage.targets === null ||
    stage.targets.width !== width ||
    stage.targets.height !== height
  ) {
    releaseFilmResponseTargets(stage);
    stage.targets = allocateFilmTargets(width, height, glare, null);
  } else if (glare && stage.targets.kernels.length === 0)
    stage.targets = allocateFilmTargets(width, height, glare, stage.targets);
  const targets: IFilmTargets = stage.targets;
  const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
  const m: number[] =
    AutoMovieCoreFilmResponse.autoMovieFilmResponseMatrix(optics);
  uniforms.tLinear!.value = targets.linear.texture;
  uniforms.tDepth!.value = targets.linear.depthTexture;
  stage.response.set(
    m[0]!,
    m[1]!,
    m[2]!,
    m[3]!,
    m[4]!,
    m[5]!,
    m[6]!,
    m[7]!,
    m[8]!,
  );
  uniforms.uCurve!.value = filmCurveIndex(optics.toneMapping);
  uniforms.uGlareStrength!.value = optics.glare?.strength ?? 0;
  const kernels: IFilmKernelTargets[] = targets.kernels;
  for (const index of [0, 1, 2]) {
    uniforms[`tGlare${index}`]!.value =
      kernels[index]?.output.texture ?? stage.blank;
    stage.glareWeights.setComponent(index, kernels[index]?.plan.weight ?? 0);
  }
  const grade: IAutoMovieFilmOptics.IGrade | undefined = optics.grade;
  uniforms.uGrade!.value = grade === undefined ? 0 : 1;
  if (grade !== undefined) {
    stage.slope.set(grade.slope.r, grade.slope.g, grade.slope.b);
    stage.offset.set(grade.offset.r, grade.offset.g, grade.offset.b);
    stage.power.set(grade.power.r, grade.power.g, grade.power.b);
    uniforms.uSaturation!.value = grade.saturation;
  }
  return targets;
}
