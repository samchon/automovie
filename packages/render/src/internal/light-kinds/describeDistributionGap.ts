import type { IAutoMovieLightDistribution } from "@automovie/interface";

/**
 * Say what a light's distribution leaves out and how the light is drawn instead.
 *
 * @returns Nothing for a table with a row for each azimuth, or one row without
 *   azimuths, and a share for each polar angle.
 */
export function describeDistributionGap(
  { polar, azimuth, shares }: IAutoMovieLightDistribution,
): string | undefined {
  if (polar.length === 0)
    return "is drawn equally bright in every direction, because its distribution has no polar angle: give the angles that its shares belong to";
  const rows: number = azimuth?.length ?? 1;
  let missing: number = 0;
  for (let i: number = 0; i < rows; ++i)
    missing += Math.max(0, polar.length - (shares[i]?.length ?? 0));
  return missing === 0
    ? undefined
    : `is drawn dark where its distribution leaves out ${missing} of ${rows * polar.length} shares: give a row for each azimuth and in it a share for each polar angle`;
}
