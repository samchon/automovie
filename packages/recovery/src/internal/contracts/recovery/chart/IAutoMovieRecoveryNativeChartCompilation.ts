import type {
  IAutoMovieRecoveryEventDomainCompilation,
} from "../map/IAutoMovieRecoveryEventDomainCompilation";
import type {
  IAutoMovieRecoveryEndpointControlOwner,
} from "../reconstruction/IAutoMovieRecoveryEndpointControlOwner";

/**
 * Successful chart compilation retaining complete native parents and endpoint
 * owners.
 */
export interface IAutoMovieRecoveryNativeChartCompilation extends IAutoMovieRecoveryEventDomainCompilation {
  /** Declared endpoint names bound to compacted recipe control indices. */
  endpointControlOwners: IAutoMovieRecoveryEndpointControlOwner[];

  /** Final U direction after applying the input winding. */
  chartDirectionU: 1 | -1;
}
