import type { ISurfaceGlideSample } from "./ISurfaceGlideSample";

/**
 * The phase-conditioned speed integral.
 */
export interface ISurfaceGlideTrajectory {
  /**
   * Total travel, metres, used to set the arc curvature.
   */
  travel: number;

  /**
   * Current displacement and phase shares on the glide's duration.
   */
  sample(t: number): ISurfaceGlideSample;
}
