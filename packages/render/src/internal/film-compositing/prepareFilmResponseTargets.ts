import { AutoMovieFilmResponse } from "@automovie/film";
import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmTargets } from "./IFilmTargets";
import { allocateFilmTargets } from "./allocateFilmTargets";
import { filmCurveIndex } from "./filmCurveIndex";
import { planFilmGlareImplementation } from "./planFilmGlareImplementation";
import { prepareFilmLook } from "./prepareFilmLook";
import { releaseFilmGlareTargets } from "./releaseFilmGlareTargets";
import { releaseFilmResponseTargets } from "./releaseFilmResponseTargets";

/**
 * Size the response stage's targets to the raster and set the final pass's
 * uniforms from the optics: the targets' textures, the response matrix, the
 * curve, the glare strength, the dither, and the look and the grade when there
 * is one.
 *
 * The first second that glares adds the glare targets, which stay for the
 * raster until a second's kernels are blurred at other levels; kernels that
 * change within their levels keep the targets. While nothing glares the final
 * pass's glare sampler reads the stage's blank texture.
 */
export function prepareFilmResponseTargets(
  stage: IFilmResponseStage,
  width: number,
  height: number,
  optics: IAutoMovieFilmOptics,
): IFilmTargets {
  const kernels: IAutoMovieFilmOptics.IGlareKernel[] =
    AutoMovieGeometryFilmPassOperations.filmGlareKernels(optics.glare);
  if (
    stage.targets === null ||
    stage.targets.width !== width ||
    stage.targets.height !== height
  ) {
    releaseFilmResponseTargets(stage);
    stage.targets = allocateFilmTargets(width, height, kernels, null);
  } else if (kernels.length !== 0) {
    const plans: IAutoMovieRenderFilmGlareKernel[] =
      planFilmGlareImplementation(height, kernels);
    const held: IFilmKernelTargets[] = stage.targets.kernels;
    if (
      held.length === plans.length &&
      held.every(
        ({ plan }: IFilmKernelTargets, index: number): boolean =>
          plan.level === plans[index]!.level,
      )
    )
      held.forEach((kernel: IFilmKernelTargets, index: number): void => {
        kernel.plan = plans[index]!;
      });
    else {
      releaseFilmGlareTargets(stage.targets);
      stage.targets =
        allocateFilmTargets(width, height, kernels, stage.targets);
    }
  }
  const targets: IFilmTargets = stage.targets;
  const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
  const m: number[] =
    AutoMovieFilmResponse.autoMovieFilmResponseMatrix(optics);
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
  uniforms.uGlareStrength!.value =
    kernels.length === 0 ? 0 : optics.glare!.strength;
  uniforms.tGlare!.value = targets.spread?.texture ?? stage.blank;
  uniforms.uDither!.value = optics.dither === true ? 1 : 0;
  prepareFilmLook(stage, optics.look);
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
