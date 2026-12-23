import { FILM_RESPONSE_SHADERS } from "../../internal/film-compositing/FILM_RESPONSE_SHADERS";

/**
 * The GLSL ES 3.00 programs of the film response stage: one full-frame vertex
 * shader and the downsample, blur, gather and final fragment shaders.
 *
 * Every program draws one full-frame quad whose fragments each read the texel
 * or texels at their own centre, so a fragment depends only on its pixel and
 * the stage's uniforms, never on an earlier frame. The final shader mirrors
 * `respondFilmColor`, the engine's CPU reference of the same response, step for
 * step. Its tone curves are three.js's own `tonemapping_pars_fragment` chunk,
 * the one the renderer compiles into a tone-mapped material, so a curve here
 * and on the compiled-scene pass is the same shader function.
 *
 * The linear frame holds colour associated with alpha, as blending over a
 * cleared target leaves it. The pyramid, blur and accumulation steps are linear
 * filters, which act on associated colour and alpha alike (Porter and Duff
 * 1984, "Compositing Digital Images", SIGGRAPH; Blinn 1994, "Compositing, Part
 * 1: Theory", IEEE CG&A 14(5)). The glare is one of them: it spreads a bright
 * source's coverage with its light, so in linear light a glared transparent
 * picture composited over a uniform backdrop equals the opaque picture of that
 * backdrop glared, the normalized filter of `(1 − a) × backdrop` being
 * `backdrop` minus the filter of `a × backdrop`. Their colour arithmetic is
 * written separately from their alpha so an opaque frame's colour is computed
 * exactly as before alpha was carried.
 */
export const AutoMovieRenderFilmResponseShaders: AutoMovieRenderFilmResponseShaders.ISources =
  FILM_RESPONSE_SHADERS;

/** Named shapes and data of `AutoMovieRenderFilmResponseShaders`. */
export namespace AutoMovieRenderFilmResponseShaders {
  /** The GLSL ES 3.00 sources of the film response's passes. */
  export interface ISources {
    /**
     * Full-frame quad: a plane of side two in clip space, with its texture
     * coordinates passed on.
     */
    readonly vertex: string;
    /**
     * One pyramid step: sampling the level above at this level's texel centre
     * with linear filtering is the mean of the 2 × 2 texels it covers when the
     * level halves exactly.
     */
    readonly downsample: string;
    /**
     * One separable Gaussian pass along `uStep`, with `uWeights[0]` at the
     * centre and `uRadius` taps on each side.
     */
    readonly blur: string;
    /**
     * One kernel's blur times `uWeight`, for associated colour and alpha alike;
     * additive blending sums the kernels into the texture `tGlare` of the final
     * pass.
     */
    readonly gather: string;
    /**
     * The final pass: glare, exposure and white balance, tone curve, clamp,
     * sRGB encoding, look, grade and dither, with the linear frame's depth written so display
     * overlays drawn afterwards are occluded by the scene.
     *
     * `uCurve` selects the tone curve: 0 none, 1 three.js's
     * `ACESFilmicToneMapping`, 2 `AgXToneMapping` and 3 `NeutralToneMapping`.
     * The chunk's `toneMappingExposure` must be 1, because `uResponse` already
     * carries the film's exposure.
     *
     * `uLook` is 0 without a look, 1 for tables read by the encoded picture and 2
     * for tables read by the light's stops within `uLookStops`, which stand for
     * the curve and the encoding. `uCurves` and `uLattice` are the entries along
     * a channel of the tables `tCurves` and `tLattice`, 0 without the table.
     * `uDither` one spreads the rounding of an 8-bit target over the pixels.
     *
     * With `uAlpha` zero the picture is opaque: alpha is written as 1 and
     * colour is responded as it is held. With `uAlpha` one the glare spreads
     * alpha with the colour, the colour is divided by that alpha into straight
     * colour, the response's colour steps run on it, and the result is
     * associated with the alpha again, which passes the response unchanged;
     * colour is 0 where alpha is 0.
     *
     * With `uLinear` one the light is written as it is held, for a target that
     * takes light instead of a picture.
     */
    readonly final: string;
    /**
     * One accumulation step: the running sum `tSum`, or zero when `uFirst` is
     * one, plus the sample `tSample`, times `uScale`, for associated colour and
     * alpha alike. Summing at unit scale and scaling once at the end keeps the
     * sum of equal samples exact.
     */
    readonly accumulate: string;
  }
}
