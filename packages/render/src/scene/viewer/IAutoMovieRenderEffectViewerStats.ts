/** Current bounded numerical summary for one deterministic effect cue. */
export interface IAutoMovieRenderEffectViewerStats {
  /** Whether the cue is active at the sampled fixed step. */
  active: boolean;

  /** Live particles that are drawn, at most `cap`. */
  particles: number;

  /** Configured hard live-particle cap. */
  cap: number;

  /** Live particles that the cap left out. Absent, the sampler did not count them. */
  omitted?: number;

  /** Sampled cue intensity. */
  intensity: number;
}
