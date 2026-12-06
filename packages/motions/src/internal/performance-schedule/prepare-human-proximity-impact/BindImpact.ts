import type { ImpactResult } from "./ImpactResult";
import type { ReadPoint } from "./ReadPoint";

/** Bind the already selected display readers to the admitted point paths. */
export type BindImpact = (
  effector: ReadPoint,
  target: ReadPoint,
) => ImpactResult | undefined;
