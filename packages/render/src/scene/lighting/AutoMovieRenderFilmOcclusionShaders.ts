import type { IAutoMovieFilmShading } from "@automovie/interface";

import { FILM_OCCLUSION_DEFAULTS } from "../../internal/film-compositing/FILM_OCCLUSION_DEFAULTS";
import { FILM_OCCLUSION_SHADERS } from "../../internal/film-compositing/FILM_OCCLUSION_SHADERS";

/**
 * The GLSL ES 3.00 programs of the film's ambient occlusion: the horizon search
 * and its plane-aware blur, both drawn as one full-frame quad over the depth
 * and view-space normal prepass at the beauty raster.
 *
 * `occlusion` follows ground-truth-based ambient occlusion (Jimenez, Wu, Pesce
 * and Jarabo 2016, "Practical real-time strategies for accurate indirect
 * occlusion"). Each pixel reconstructs its view-space position from depth and
 * takes `uDirections` slices, rotated by its cell of a 4 x 4 Bayer pattern and
 * by the golden angle times the accumulation sample index. Along each slice it
 * steps `uSteps` times per side out to `uRadius` metres projected to the
 * screen. A sample that raises the horizon hides the closed-form
 * cosine-weighted visibility of the arc it covers, times a weight that falls
 * from one to zero over the last share `uFalloff` of the radius (the per-sample
 * attenuation of Bavoil, Sainz and Dimitrov 2008, "Image-space horizon-based
 * ambient occlusion"). That equals tracing rays whose hits count by the same
 * weight, up to the number of slices and steps. `uThin` lengthens an offset
 * along the view, so a surface seen before a far one hides less of it.
 *
 * `blur` averages the 4 x 4 block the pattern repeats over. A neighbour counts
 * by `exp(-d^2)`, `d` being its distance from the plane of the pixel in pixels
 * at that depth, so every rotation contributes once on a flat surface at any
 * scale and slope, and edges stay sharp. Every fragment reads only its own
 * block of texels and the uniforms of this draw, never an earlier frame.
 *
 * The raster has `uBlock` pixels per side of an output pixel. The search runs once
 * in each such block, at its texel `uCell`, and the blur gives every pixel of the
 * raster the mean of the searched texels around it that lie on its plane.
 * Where no neighbour shares the plane the pixel stays lit. The stage keeps
 * the full raster if the picture has too few samples to visit every cell.
 *
 * The steps grow by one constant factor: step `i` of `n` lies `r^((i + 0.5) / n)`
 * pixels away, `r` being the projected radius in pixels, and is snapped to the
 * centre of a depth texel. The number of steps that meet a surface therefore
 * depends on its size over its distance, and not on how far away it lies.
 *
 * `DEFAULTS` are the settings of a film that states only its radius.
 */
export const AutoMovieRenderFilmOcclusionShaders: AutoMovieRenderFilmOcclusionShaders.IPublished =
  { ...FILM_OCCLUSION_SHADERS, DEFAULTS: FILM_OCCLUSION_DEFAULTS };

/** Named shapes and data of `AutoMovieRenderFilmOcclusionShaders`. */
export namespace AutoMovieRenderFilmOcclusionShaders {
  /** The programs with the settings of a film that states only its radius. */
  export interface IPublished extends ISources {
    /** Falloff, thin-surface compensation, directions and steps. */
    readonly DEFAULTS: Readonly<Required<Omit<IAutoMovieFilmShading.IOcclusion, "radius">>>;
  }

  /** The GLSL ES 3.00 sources of the ambient occlusion's two passes. */
  export interface ISources {
    /** The horizon search, writing visibility in red. */
    readonly occlusion: string;
    /** The 4 × 4 plane-aware blur of the visibility. */
    readonly blur: string;
  }
}
