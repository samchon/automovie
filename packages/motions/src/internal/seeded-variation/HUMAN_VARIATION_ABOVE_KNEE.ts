import { HUMAN_VARIATION_PROSTHETIC_SOURCE } from "./HUMAN_VARIATION_PROSTHETIC_SOURCE";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";

export const HUMAN_VARIATION_ABOVE_KNEE: IHumanVariationProfileRow = {
  step: (0.6442 + 0.6573) / 2,
  cadence: 100.7493,
  width: 0.1651,
  swing: 1 - ((0.807 + 0.7157) * 100.7493) / 240,
  asymmetry: (0.807 - 0.7157) / (0.807 + 0.7157),
  citation: `${HUMAN_VARIATION_PROSTHETIC_SOURCE}, transfemoral cohort`,
};
