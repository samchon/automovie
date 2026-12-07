import { HUMAN_VARIATION_LATE_PREGNANCY_SOURCE } from "./HUMAN_VARIATION_LATE_PREGNANCY_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_PREGNANCY: readonly IHumanVariationProfileRow[] = [
  {
    step: 1.41 / 2,
    cadence: 119.9,
    swing: 1 - 0.6,
    citation: "Does the first trimester of pregnancy induce alterations in the walking pattern? (2019), Table 2, doi:10.1371/journal.pone.0209766",
  },
  {
    step: 0.63,
    cadence: 120 / 1.081,
    width: 0.096,
    swing: (0.439 + 0.438) / (2 * 1.081),
    citation: `${HUMAN_VARIATION_LATE_PREGNANCY_SOURCE}, second trimester`,
  },
  {
    step: (0.616 + 0.618) / 2,
    cadence: 120 / 1.091,
    width: 0.101,
    swing: (0.435 + 0.436) / (2 * 1.091),
    citation: `${HUMAN_VARIATION_LATE_PREGNANCY_SOURCE}, third trimester`,
  },
];
