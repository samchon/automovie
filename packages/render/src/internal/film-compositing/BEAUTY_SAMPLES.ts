/**
 * Depth and coverage samples per texel of the frames beauty is drawn into.
 *
 * Supersampling alone gives a pixel four coverage steps, so a strand, lash or
 * edge narrower than a texel is drawn at some texels and missed at others.
 * These samples add coverage steps without shading any surface again. Every
 * WebGL 2 context offers at least this many.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): multisampled offscreen target sample count
 */
export const BEAUTY_SAMPLES = 4 as const;
