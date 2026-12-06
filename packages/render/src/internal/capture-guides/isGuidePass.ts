import type { AutoMovieGuidePass } from "@automovie/interface";

import { GUIDE_PASSES } from "./GUIDE_PASSES";

/**
 * Whether a string names a guide pass, narrowing it to `AutoMovieGuidePass`.
 *
 * The comparison is exact and case-sensitive against {@link GUIDE_PASSES}.
 */
export function isGuidePass(value: string): value is AutoMovieGuidePass {
  return GUIDE_PASSES.some(
    (pass: AutoMovieGuidePass): boolean => pass === value,
  );
}
