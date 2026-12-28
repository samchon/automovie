import type {
  IAutoMovieErrorBase,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

/** Tell the settings that were replaced beside what the operation made of them. */
export function tellRecoverySettings<T, Finding extends IAutoMovieErrorBase, Fallback>(
  result: IAutoMovieResult<T, Finding, Fallback>,
  found: readonly IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieResult<T, Finding | IAutoMovieRecoveryError.IAdmission, T | Fallback> {
  if (found.length === 0) return result;
  return {
    ...result,
    success: false,
    errors: [...found, ...(result.success ? [] : result.errors)],
  };
}
