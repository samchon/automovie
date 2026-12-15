import { FILM_OCCLUSION_SHADERS } from "../../internal/film-compositing/FILM_OCCLUSION_SHADERS";

/**
 * The GLSL ES 3.00 programs of the film's ambient occlusion: the horizon search
 * and its depth-aware blur, both drawn as one full-frame quad over the depth
 * and view-space normal prepass at the beauty raster.
 *
 * `occlusion` is ground-truth-based ambient occlusion (Jimenez, Wu, Pesce and
 * Jarabo 2016, "Practical real-time strategies for accurate indirect
 * occlusion"). Each pixel reconstructs its view-space position from depth and
 * takes four slice directions, rotated by its cell of a 4 × 4 Bayer pattern and
 * by the golden angle times the accumulation sample index. Along each slice it
 * steps eight times per side out to `uRadius` metres projected to the screen,
 * keeps the highest horizon among samples nearer than the radius, and adds the
 * slice's closed-form cosine-weighted visibility, which `sliceVisibility`
 * states on the CPU. `blur` averages the 4 × 4 block the pattern repeats over,
 * keeping only neighbours whose view depth lies within 5 % of the pixel's, so
 * every rotation contributes once and edges stay sharp. Every fragment reads
 * only its own block of texels and the uniforms of this draw, never an earlier
 * frame.
 */
export const AutoMovieRenderFilmOcclusionShaders: AutoMovieRenderFilmOcclusionShaders.ISources =
  FILM_OCCLUSION_SHADERS;

/** Named shapes and data of `AutoMovieRenderFilmOcclusionShaders`. */
export namespace AutoMovieRenderFilmOcclusionShaders {
  /** The GLSL ES 3.00 sources of the ambient occlusion's two passes. */
  export interface ISources {
    /** The horizon search, writing visibility in red. */
    readonly occlusion: string;
    /** The 4 × 4 depth-aware blur of the visibility. */
    readonly blur: string;
  }
}
