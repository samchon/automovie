import type { IAutoMovieRecoveryError } from "@automovie/interface";

/**
 * A recovery kernel stopped because its data or work limit gave no solution.
 *
 * The arguments met the contract of the kernel, so its caller can try another
 * hypothesis or refuse the fit. A broken contract throws a plain Error.
 */
export class RecoverySolverRefusal extends Error {
  public override readonly name: string = "RecoverySolverRefusal";

  /** Why the solve stopped. */
  public readonly termination: IAutoMovieRecoveryError.IUndecidedValue["termination"];

  public constructor(
    termination: IAutoMovieRecoveryError.IUndecidedValue["termination"],
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.termination = termination;
  }
}
