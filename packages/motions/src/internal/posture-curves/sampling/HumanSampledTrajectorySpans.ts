/**
 * A sampled trajectory's clock: one span per break-delimited interval, each
 * its start, the marks inside it and its end, ascending.
 */
export type HumanSampledTrajectorySpans = readonly (readonly number[])[];
