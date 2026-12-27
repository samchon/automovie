import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Draw a reproducible ordered subset without replacement from a discrete
 * population. Supply its positive size, a supported sample size, a 32-bit
 * unsigned seed, an integer model domain and a nonnegative integer trial
 * identity. Malformed sample identities throw.
 */
export function sampleRecoveryCameraIndices(
  population: number,
  sampleSize: number,
  seed: number,
  domain: number,
  trial: number,
): number[] {
  if (
    Number.isSafeInteger(population) &&
    Number.isSafeInteger(sampleSize) &&
    Number.isSafeInteger(seed) &&
    Number.isSafeInteger(domain) &&
    Number.isSafeInteger(trial) &&
    sampleSize >= 1 &&
    population >= sampleSize &&
    seed >= 0 &&
    seed <= 0xffffffff &&
    trial >= 0
  ) {
    // Admitted finite sample identity.
  } else
    throw new Error(
      "camera-sampling: admitted finite sample identity required",
    );
  // Only the suffix positions disturbed by previous draws differ
  // from their own indices. The emitted prefix no longer participates.
  const displaced = new Map<number, number>();
  const indices: number[] = [];
  for (let at: number = 0; at < sampleSize; at++) {
    const selected: number =
      at +
      Math.floor(
        AutoMovieGeometryMath.seededValue(seed, domain, trial, at) *
          (population - at),
      );
    indices.push(displaced.get(selected) ?? selected);
    if (selected !== at) displaced.set(selected, displaced.get(at) ?? at);
    displaced.delete(at);
  }
  return indices;
}
