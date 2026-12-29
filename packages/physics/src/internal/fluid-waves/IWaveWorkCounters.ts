/** Optional internal work counters observed by unit tests without spying on workspace modules. */
export interface IWaveWorkCounters {
  horizontalEvaluations: number;
  backtracks: number;
  jacobians: number;
  trigPairs: number;
  acceptanceChecks: number;
  certifiedTrigChecks: number;
  unresolvedInversions: number;
}
