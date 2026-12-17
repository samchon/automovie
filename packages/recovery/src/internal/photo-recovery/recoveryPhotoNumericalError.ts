/** Mark a recoverable photo-specific numerical failure by owner identity. */
export function recoveryPhotoNumericalError(message: string): Error {
  return new Error(message, { cause: recoveryPhotoNumericalError });
}
