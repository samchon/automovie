import { certifyClearance } from "../../internal/clearance/certifyClearance";
import { readObstacle } from "../../internal/clearance/readObstacle";
import { sweepObstacles } from "../../internal/clearance/sweepObstacles";
import type { ISeparationBreach as internalISeparationBreach } from "../../internal/swept-separation/ISeparationBreach";
import type { ISeparationMotion as internalISeparationMotion } from "../../internal/swept-separation/ISeparationMotion";
import { certifySeparation } from "../../internal/swept-separation/certifySeparation";

/** Distance, first hit and continuous separation in world metres. */
export namespace AutoMoviePhysicsClearance {
  /** Signed distance to a solid or unsigned distance to a bounded sheet. */
  export const point: typeof readObstacle = readObstacle;

  /** Cast a sphere, or a segment at zero radius, against fixed world poses. */
  export const sweep: typeof sweepObstacles = sweepObstacles;

  /**
   * Check strict separation on one continuous closed interval in film seconds.
   * Supply both upper speed bounds in metres per second, the minimum clearance,
   * an absolute distance error in metres and a signed distance reader. Split
   * jumps before calling and test both one-sided poses separately.
   */
  export const certify: typeof certifyClearance = certifyClearance;

  export type ISeparationBreach = internalISeparationBreach;
  export type ISeparationMotion = internalISeparationMotion;

  /**
   * Prove that every pair of a separation set keeps its gap throughout an
   * interval, or return where each failing pair comes closest. The caller
   * bounds how far each bone travels.
   */
  export const certifyPairs: typeof certifySeparation = certifySeparation;
}
