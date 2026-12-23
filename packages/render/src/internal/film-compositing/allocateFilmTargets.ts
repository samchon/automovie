import { AutoMovieFilmPass } from "@automovie/film";
import type { IAutoMovieFilmPassPlan } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";
import { BEAUTY_SAMPLES } from "./BEAUTY_SAMPLES";
import type { IFilmKernelTargets } from "./IFilmKernelTargets";
import type { IFilmTargets } from "./IFilmTargets";
import { createFilmPassTarget } from "./createFilmPassTarget";
import { planFilmGlareImplementation } from "./planFilmGlareImplementation";

/**
 * Make the film response stage's planned targets at a raster, keeping those
 * `held` already has: the linear frame, and the glare pyramid and each kernel's
 * blur pair once the film glares. Only the linear frame, which alone receives
 * geometry, is multisampled. The caller owns and disposes them.
 */
export function allocateFilmTargets(
  width: number,
  height: number,
  glare: boolean,
  held: IFilmTargets | null,
): IFilmTargets {
  const [linear, ...glares]: IAutoMovieFilmPassPlan.ITarget[] =
    AutoMovieFilmPass.responseTargets(width, height, glare);
  const targets: THREE.WebGLRenderTarget[] = glares.map(
    (target: IAutoMovieFilmPassPlan.ITarget): THREE.WebGLRenderTarget =>
      createFilmPassTarget(target, THREE.LinearFilter),
  );

  // The plan lists the pyramid first, then an across and an output per kernel.
  const depth: number = glares.filter(
    ({ name }: IAutoMovieFilmPassPlan.ITarget): boolean =>
      name === "glareLevel",
  ).length;
  return {
    width,
    height,
    linear: held?.linear ?? createFilmPassTarget(linear!, THREE.LinearFilter, BEAUTY_SAMPLES),
    pyramid: targets.slice(0, depth),
    kernels: glare
      ? planFilmGlareImplementation(height).map(
          (
            plan: IAutoMovieRenderFilmGlareKernel,
            index: number,
          ): IFilmKernelTargets => ({
            plan,
            across: targets[depth + 2 * index]!,
            output: targets[depth + 2 * index + 1]!,
          }),
        )
      : [],
  };
}
