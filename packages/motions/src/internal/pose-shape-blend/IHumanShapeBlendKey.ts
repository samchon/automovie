import type { IHumanShapeBlendOrigin } from "./IHumanShapeBlendOrigin";

/**
 * One bone's fixed blend operands, clinical degrees.
 */
export interface IHumanShapeBlendKey extends IHumanShapeBlendOrigin {
  /**
   * The second shape's angles less the first's.
   */
  difference: readonly [number, number, number];
}
