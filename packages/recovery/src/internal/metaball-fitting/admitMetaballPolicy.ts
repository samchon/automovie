import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMetaball,
} from "../contracts";

import type { IRecoverySettingRule } from "../operation-settings/IRecoverySettingRule";
import { RECOVERY_METRE_TOLERANCE } from "../operation-settings/RECOVERY_METRE_TOLERANCE";
import { describeRecoverySettings } from "../operation-settings/describeRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/** The saved policy is JSON, which holds no infinite number. */
const COUNT = { least: 1, most: Number.MAX_SAFE_INTEGER } as const;

const RULES = {
  ...RECOVERY_METRE_TOLERANCE,
  maxElements: { ...COUNT, assumed: 16 },
  maxIterations: { ...COUNT, assumed: 128 },
  maxSamples: { ...COUNT, assumed: 2048 },
} as const satisfies Readonly<Record<string, IRecoverySettingRule>>;

/**
 * Project the saved fit policy so caller extensions cannot retain geometry.
 *
 * A ball that is not harder than one shows no surface of its own, so such a
 * hardness is left out and the fit chooses one. A tolerance or limit without a
 * meaning is assumed.
 *
 * @param diagnostics Takes a line about each replaced setting.
 */
export function admitMetaballPolicy(
  policy: IAutoMovieRecoveryMetaball.IPolicy,
  diagnostics: string[],
): IAutoMovieRecoveryMetaball.IPolicy {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const { toleranceMm, maxElements, maxIterations, maxSamples,
    sourceOrientationSign, exactCoordinateAliases, hardness } = settleRecoverySettings(
      policy,
      "policy",
      ["toleranceMm", "maxElements", "maxIterations", "maxSamples"],
      found,
      RULES,
    );
  diagnostics.push(...describeRecoverySettings(found));
  return {
    toleranceMm,
    maxElements,
    maxIterations,
    maxSamples,
    sourceOrientationSign,
    exactCoordinateAliases,
    ...(hardness !== undefined && hardness > 1 && hardness < Infinity ? { hardness } : {}),
  };
}
