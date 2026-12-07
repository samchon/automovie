import type { AutoMovieGuidePass } from "@automovie/interface";

import { isGuidePass } from "../capture-guides/isGuidePass";

/**
 * Admit the control passes drawn beside a film, preserving their requested
 * order.
 */
export function admitDrawControlPasses(
  passes: readonly string[],
): Exclude<AutoMovieGuidePass, "beauty">[] {
  const admitted: Exclude<AutoMovieGuidePass, "beauty">[] = [];
  for (const pass of passes) {
    if (!isGuidePass(pass))
      throw new Error(`Control pass "${pass}" is not a guide pass`);
    if (pass === "beauty")
      throw new Error(
        'Control pass "beauty" is the film itself; name only the guide passes drawn beside it',
      );
    if (admitted.includes(pass))
      throw new Error(`Control pass "${pass}" is named twice`);
    admitted.push(pass);
  }
  return admitted;
}
