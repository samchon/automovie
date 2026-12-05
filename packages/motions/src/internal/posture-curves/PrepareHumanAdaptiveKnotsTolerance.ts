import type { IPrepareHumanAdaptiveKnotsToleranceAbsolute } from "./IPrepareHumanAdaptiveKnotsToleranceAbsolute";
import type { IPrepareHumanAdaptiveKnotsToleranceRelative } from "./IPrepareHumanAdaptiveKnotsToleranceRelative";

/**
 * The paper's tolerance: relative `δ` with scale `ε`, or the absolute limit
 * of that criterion as `δ → 0` with `δ ε` held at the bound, where the
 * requirement is in the function's own units (a millimetre, a degree).
 */
export type PrepareHumanAdaptiveKnotsTolerance = IPrepareHumanAdaptiveKnotsToleranceRelative | IPrepareHumanAdaptiveKnotsToleranceAbsolute;
