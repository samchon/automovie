import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieToneMapping,
  IAutoMovieFilmOptics,
} from "@automovie/interface";
import type * as THREE from "three";

import { TONE_CURVES } from "../environment-lighting/TONE_CURVES";

/**
 * The film optics that respond to light as the renderer's own settings do. The
 * film multiplies light by `1 / (1.2 × 2^ev100)`, so an exposure of `e` is the
 * exposure value `-log2(1.2 e)`.
 */
export function readRendererOptics(
  renderer: Pick<THREE.WebGLRenderer, "toneMapping" | "toneMappingExposure">,
): IAutoMovieFilmOptics {
  const curves: AutoMovieToneMapping[] = Object.keys(
    TONE_CURVES,
  ) as AutoMovieToneMapping[];
  const toneMapping: AutoMovieToneMapping | undefined = curves.find(
    (curve: AutoMovieToneMapping): boolean => TONE_CURVES[curve].renderer === renderer.toneMapping,
  );
  if (toneMapping === undefined)
    throw new Error(`The renderer's tone mapping ${renderer.toneMapping} is none of the film's curves: ${curves.join(", ")}`);
  return {
    ev100: -AutoMovieGeometryMath.log(1.2 * renderer.toneMappingExposure) * Math.LOG2E,
    toneMapping,
  };
}
