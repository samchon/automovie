import type { IAutoMovieRecoveryImageFeatureExtractor } from "@automovie/interface";

import { RECOVERY_SCALE_SPACE_RULES } from "./RECOVERY_SCALE_SPACE_RULES";
import { extractRecoveryImageFeatures } from "./extractRecoveryImageFeatures";

/** The extractor that an estimate uses unless its caller supplies another. */
export const RECOVERY_SCALE_SPACE_EXTRACTOR: IAutoMovieRecoveryImageFeatureExtractor = {
  id: RECOVERY_SCALE_SPACE_RULES.id,
  length: (RECOVERY_SCALE_SPACE_RULES.cells * RECOVERY_SCALE_SPACE_RULES.cells) * RECOVERY_SCALE_SPACE_RULES.directions,
  extract: extractRecoveryImageFeatures,
};
