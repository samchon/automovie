import { prepareHumanVariationDrawUniforms } from "./prepareHumanVariationDrawUniforms";

/**
 * The two uniform values of a disc point's repeat, prepared once for every
 * reader.
 */
export const HUMAN_VARIATION_DISC_UNIFORMS: ReturnType<
  typeof prepareHumanVariationDrawUniforms
> = prepareHumanVariationDrawUniforms(2);
