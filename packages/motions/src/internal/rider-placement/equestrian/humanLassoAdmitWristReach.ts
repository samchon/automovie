import { HUMAN_LASSO_ADMIT_ELBOW } from "./HUMAN_LASSO_ADMIT_ELBOW";

/**
 * The wrist's distance from the shoulder with the elbow at `ELBOW`, by the
 * law of cosines over the upper arm and the forearm: `sqrt(u² + f² + 2 u f
 * cos(ELBOW))`.
 * Parameter upper: The upper arm's length, metres.
 * Parameter fore: The forearm's length, metres.
 * Returns: Metres.
 */
export function humanLassoAdmitWristReach(upper: number, fore: number): number {
  return Math.sqrt(
    upper * upper +
      fore * fore +
      2 * upper * fore * Math.cos((HUMAN_LASSO_ADMIT_ELBOW * Math.PI) / 180),
  );
}
