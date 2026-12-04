import type { IHumanFitPairsCapsule } from "../../internal/collider-distance/IHumanFitPairsCapsule";

/*
 * Two capsules kept apart.
 */
export interface IHumanFitPairsPair {
  /*
   * The first capsule.
   */
  a: IHumanFitPairsCapsule;

  /*
   * The second capsule.
   */
  b: IHumanFitPairsCapsule;
}
