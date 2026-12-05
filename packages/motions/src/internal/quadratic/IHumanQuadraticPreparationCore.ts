import type { HumanQuadraticPreparationCore } from "./HumanQuadraticPreparationCore";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Shared scaled matrices/scales without solve-local intervals or raw loans.
 *
 * Reuses Band.IScaled's numeric representation but excludes lo/hi/weight, raw
 * layouts and lazy exceptional restoration, which belong to one-shot wrappers
 * or fixed models. Defines exactly the fields preparation retains and every
 * algebra consumer reads; the existing scaled representation remains owned by
 * Band. Uses Omit on the owning type rather than a parallel matrix contract and
 * stores no solver iterates. Names the shared numeric core and why intervals,
 * weights and original-input loans are excluded.
 */
export type IHumanQuadraticPreparationCore = Omit<IHumanQuadraticBandScaled, HumanQuadraticPreparationCore>;
