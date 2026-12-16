import type { IRecoveryHumanPhotoValue } from "./IRecoveryHumanPhotoValue";

/**
 * The mean of a measure's photo readings, the least-squares value of repeated
 * measurements of one quantity. The caller passes at least one finite positive
 * reading. The running update stays between the smallest and largest reading,
 * so unlike a sum it cannot overflow.
 */
export function meanRecoveryHumanPhotoReadings(
  values: readonly IRecoveryHumanPhotoValue[],
): number {
  let mean: number = 0;
  for (const [index, value] of values.entries())
    mean += (value.value - mean) / (index + 1);
  return mean;
}
