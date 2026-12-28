import type {
  IAutoMovieRecoveryAnalyticDomainsInput,
} from "../map/IAutoMovieRecoveryAnalyticDomainsInput";
import type {
  IAutoMovieRecoveryTensorFamily,
} from "./IAutoMovieRecoveryTensorFamily";

/**
 * Analytic recipes with the optional tensor ownership claims checked for
 * conflicts.
 */
export interface IAutoMovieRecoveryAnalyticRealizationInput extends IAutoMovieRecoveryAnalyticDomainsInput {
  /** Optional ownership claims used to reject duplicate analytic generation. */
  tensorFamilies?: readonly Pick<
    IAutoMovieRecoveryTensorFamily,
    "replacedGroups"
  >[];
}
