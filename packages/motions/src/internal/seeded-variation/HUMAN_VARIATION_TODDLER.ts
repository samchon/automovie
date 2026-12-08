import { HUMAN_VARIATION_PEDIATRIC_SOURCE } from "./HUMAN_VARIATION_PEDIATRIC_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_TODDLER: IHumanVariationProfileRow = {
  step: 0.34,
  cadence: 60 / 0.38,
  width: 0.09,
  swing: 0.26 / 0.75,
  citation: `${HUMAN_VARIATION_PEDIATRIC_SOURCE}, age 2 cohort`,
};
