import type {
  AutoMovieRecoveryOperator,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryResult,
  IAutoMovieResult,
} from "@automovie/interface";

/** Publish an interrupted recovery with the last usable observation. */
export function interruptedRecovery(
  operator: AutoMovieRecoveryOperator,
  interruption: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError>,
): Extract<
  IAutoMovieRecoveryResult<never>,
  IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError>
>;

export function interruptedRecovery<T>(
  operator: AutoMovieRecoveryOperator,
  interruption: IAutoMovieResult.IFailure<T | null, IAutoMovieRecoveryError>,
): Extract<
  IAutoMovieRecoveryResult<T>,
  IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>
>;

export function interruptedRecovery<T>(
  operator: AutoMovieRecoveryOperator,
  interruption: IAutoMovieResult.IFailure<T | null, IAutoMovieRecoveryError>,
): Extract<
  IAutoMovieRecoveryResult<T>,
  IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>
> {
  if (interruption.errors.some(({ kind }): boolean => kind === "cancelled"))
    return { ...interruption, operator, type: "cancelled" };
  if (interruption.value !== null)
    return { ...interruption, value: interruption.value, operator, type: "partial" };
  const undecided: IAutoMovieRecoveryError.IUndecided[] =
    interruption.errors.filter(
      (finding: IAutoMovieRecoveryError): finding is IAutoMovieRecoveryError.IUndecided =>
        finding.kind === "undecided",
    );
  if (undecided.length > 0 && undecided.length === interruption.errors.length)
    return { ...interruption, operator, type: "undecided", undecided };
  if (
    interruption.errors.some(({ kind }): boolean => kind === "camera-budget")
  )
    return { ...interruption, operator, type: "failed" };
  return { ...interruption, operator, type: "refused" };
}
