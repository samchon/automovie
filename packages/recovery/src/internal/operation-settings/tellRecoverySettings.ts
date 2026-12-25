import type {
  IAutoMovieError,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Tell the settings that were replaced beside what the operation made of them. */
export function tellRecoverySettings<T, Finding extends IAutoMovieError, Fallback>(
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
