import type { IImpactContact } from "./IImpactContact";

/** What one touch has to reach in a common solve. */
export interface IImpactAim {
  /** The touch. */
  readonly contact: IImpactContact;

  /** Least speed along its normal afterwards. */
  readonly aim: number;

  /** Push along its normal if that is known already, else `null`. */
  readonly fixed: number | null;
}
