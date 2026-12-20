import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IBakeFilmProbesImplementationProps } from "../../internal/film-compositing/IBakeFilmProbesImplementationProps";
import { bakeFilmLightProbes } from "../../internal/film-compositing/bakeFilmLightProbes";
import type { IAutoMovieRenderFilmIndirectRenderer } from "./IAutoMovieRenderFilmIndirectRenderer";

/** Public operations for Auto Movie Render Film Shading. */
export namespace AutoMovieRenderFilmShading {
  /**
   * Bake a film's irradiance probes: for each grid point of `probes`, draw the
   * static `layer` into six 32-texel cube faces and project them with
   * `AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe`.
   *
   * Each face is a 90° perspective camera at the probe whose layer mask is
   * `layer` alone, so only the static set and the lights on that layer draw,
   * with their shadows, emission and the scene's image lighting on surfaces.
   * The six faces render side by side into one 192 × 32 float target, cleared
   * to black with the scene's background off, so texels that see no geometry
   * add nothing and the sky, which image lighting already brings to every
   * material, is not counted twice. A second render of the same faces with a
   * double-sided material that writes one on back faces marks the texels that
   * look into a solid. Both are read back and handed to the projection, which
   * marks the probe invalid when more than a quarter of its texels see back
   * faces.
   *
   * The renderer's target, clear colour and alpha, clear policy, tone curve and
   * exposure, and the scene's background and override material are restored
   * before it returns or throws. Nothing earlier than this call is read, so a
   * bake depends only on the scene as it stands: one bounce.
   *
   * @throws When the renderer cannot clear or read back a target.
   */
  export function bakeProbes(
    props: IBakeFilmProbesImplementationProps,
  ): IAutoMovieIrradianceVolume {
    return bakeFilmLightProbes(props);
  }

  /** Inputs for baking one second's irradiance probes. */
  export interface IBakeProbeProps {
    /** The renderer, with its read-back members. */
    renderer: IAutoMovieRenderFilmIndirectRenderer;
    /** The scene placed at the drawn second. */
    scene: THREE.Scene;
    /** The admitted probes request. */
    probes: IAutoMovieFilmShading.IProbes;
  }
}
