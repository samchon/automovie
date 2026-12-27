import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoverySettingRule } from "./IRecoverySettingRule";

/** The rule of a tolerance in millimetres that is handed on in metres: it stays above 0 there too. */
export const RECOVERY_METRE_TOLERANCE = {
  toleranceMm: { least: AutoMovieGeometryMath.pow(2, -1022), assumed: 1 },
} as const satisfies Readonly<Record<string, IRecoverySettingRule>>;
