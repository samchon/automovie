import type { IImpactContact } from "./IImpactContact";

/**
 * Share of the speeds at a touch (`1e-3`) above which what still approaches is returned as such. It admits no
 * approach. The last stop asks every touch for none, so its `residual` is at least that share and
 * tells a smaller one down to the solver tolerance.
 */
const ENDED: number = 1 / 1_000;

/** Remaining normal approach as a share of the physical row scale. */
export function remainingApproach(
  contacts: readonly IImpactContact[],
  speeds: Float64Array,
  scales: Float64Array,
): number {
  const rest: number = Math.max(
    ...contacts.map(({ row }) => (scales[row] > 0 ? -speeds[row] / scales[row] : 0)),
  );
  return rest > ENDED ? rest : 0;
}
