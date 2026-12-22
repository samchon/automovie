import type { IGarmentPair } from "./IGarmentPair";

/** One pair that reaches its offset while the particles travel. */
export interface IGarmentImpact extends Omit<IGarmentPair, "type"> {
  /** Share of the travel that keeps this pair apart. */
  readonly time: number;
}
