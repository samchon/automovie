import { HUMAN_VARIATION_OBESITY_SOURCE } from "./HUMAN_VARIATION_OBESITY_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_OBESE: readonly IHumanVariationProfileRow[] = [
  {
    step: 1.34 / 2,
    cadence: 120,
    citation: `${HUMAN_VARIATION_OBESITY_SOURCE}, BMI [30, 35)`,
  },
  {
    step: 1.26 / 2,
    cadence: 109,
    citation: `${HUMAN_VARIATION_OBESITY_SOURCE}, BMI [35, 40)`,
  },
  {
    step: 1.29 / 2,
    cadence: 109,
    citation: `${HUMAN_VARIATION_OBESITY_SOURCE}, BMI ≥40`,
  },
];
