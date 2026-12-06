import { HUMAN_VARIATION_PROSTHETIC_SOURCE } from "./HUMAN_VARIATION_PROSTHETIC_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_BELOW_KNEE: IHumanVariationProfileRow = {
  step: (0.6649 + 0.6689) / 2,
  cadence: 103.7823,
  width: 0.1299,
  swing: 1 - ((0.7704 + 0.7301) * 103.7823) / 240,
  asymmetry: (0.7704 - 0.7301) / (0.7704 + 0.7301),
  citation: `${HUMAN_VARIATION_PROSTHETIC_SOURCE}, transtibial cohort`,
};
