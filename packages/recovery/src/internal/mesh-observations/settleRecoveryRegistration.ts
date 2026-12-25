import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryRegistration,
} from "@automovie/interface";

import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/** The registration with a unit that has a length; millimetres stand in for another. */
export function settleRecoveryRegistration(
  given: IAutoMovieRecoveryRegistration,
  path: string,
  found: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryRegistration {
  return settleRecoverySettings(given, path, ["metresPerUnit"], found, {
    metresPerUnit: { above: 0, below: Infinity, assumed: METRES_PER_MILLIMETRE },
  });
}
