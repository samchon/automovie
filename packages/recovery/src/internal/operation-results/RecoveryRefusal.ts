import type { AutoMovieRecoveryRefusalCode } from "@automovie/interface";

/**
 * One chart or named domain could not be built, with the cause as a code.
 *
 * A batch catches it, keeps the other charts and stores the code beside the
 * sentence. The sentence is for a person; no program reads it.
 */
export class RecoveryRefusal extends Error {
  /** Why nothing was built. */
  public readonly code: AutoMovieRecoveryRefusalCode;

  public constructor(
    code: AutoMovieRecoveryRefusalCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.code = code;
  }
}
