import type { IHairFilter } from "./IHairFilter";
import type { IHairPointwise } from "./IHairPointwise";
import type { IHairUpsample } from "./IHairUpsample";
import type { IHairWeights } from "./IHairWeights";

/** One float32 NHWC graph. Offsets count floats after the JSON header. */
export interface IHairPlan {
  input: number;
  output: number;
  constants: IHairWeights[];
  steps: (IHairFilter | IHairPointwise | IHairUpsample)[];
}
