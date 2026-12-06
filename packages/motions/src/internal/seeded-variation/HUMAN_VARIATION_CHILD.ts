import { HUMAN_VARIATION_PEDIATRIC_SOURCE } from "./HUMAN_VARIATION_PEDIATRIC_SOURCE";
import { HUMAN_VARIATION_SCHOOL_AGE_SOURCE } from "./HUMAN_VARIATION_SCHOOL_AGE_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_CHILD: readonly IHumanVariationProfileRow[] = [
  {
    step: 0.38,
    cadence: 60 / 0.38,
    width: 0.08,
    swing: 0.27 / 0.76,
    citation: `${HUMAN_VARIATION_PEDIATRIC_SOURCE}, age 3 cohort`,
  },
  {
    step: (0.4843 + 0.4817) / 2,
    cadence: ((2.45 + 2.5) / 2) * 60,
    swing: (0.34 * 2.45 + 0.33 * 2.5) / 4,
    citation: "Reference Values of Spatial and Temporal Gait Parameters in a Contemporary Sample of Spanish Preschool Children (2022), Table 1, equal average of the age 4 boys' and girls' means, doi:10.3390/children9081150",
  },
  {
    step: 0.545,
    cadence: 140,
    width: 0.078,
    swing: 0.424,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.581,
    cadence: 136.6,
    width: 0.078,
    swing: 0.43,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.597,
    cadence: 133.1,
    width: 0.085,
    swing: 0.429,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.631,
    cadence: 130.8,
    width: 0.08,
    swing: 0.43,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.631,
    cadence: 125.8,
    width: 0.089,
    swing: 0.426,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.674,
    cadence: 123.4,
    width: 0.091,
    swing: 0.427,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.687,
    cadence: 119.9,
    width: 0.09,
    swing: 0.417,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
  {
    step: 0.726,
    cadence: 114.6,
    width: 0.087,
    swing: 0.418,
    citation: HUMAN_VARIATION_SCHOOL_AGE_SOURCE,
  },
];
