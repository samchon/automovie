import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";

/**
 * The one truncated standard normal value of a one-component slot's repeat,
 * prepared once for every reader.
 */
export const HUMAN_VARIATION_DRAW_NORMAL: ReturnType<
  typeof prepareHumanVariationDrawNormals
> = prepareHumanVariationDrawNormals(1);
