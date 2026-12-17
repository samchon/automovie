/**
 * Whether a product or quotient of finite positive photo quantities stayed a
 * finite positive number: it detects the calculation's own overflow to
 * infinity or underflow to zero, not an invalid input.
 */
export function isRecoveryHumanPhotoRepresentable(value: number): boolean {
  return value > 0 && value < Infinity;
}
