import type { IAutoMovieEffectSample } from "@automovie/interface";

/** Current bounded numerical summary for one deterministic effect cue. */
export interface IAutoMovieRenderEffectViewerStats {
  /** Whether the cue is active at the sampled fixed step. */
  active: boolean;

  /** Live billboards after LOD and cap enforcement. */
  particles: number;

  /** Configured hard live-particle cap. */
  cap: number;

  /** Live particles that a limit left out. Absent, the sampler did not count them. */
  omitted?: IAutoMovieEffectSample.IOmitted;

  /** Sampled cue intensity. */
  intensity: number;
}
