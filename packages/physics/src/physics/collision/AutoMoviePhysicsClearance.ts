import { certifyClearance } from "../../internal/clearance/certifyClearance";
import { readObstacle } from "../../internal/clearance/readObstacle";
import { sweepObstacles } from "../../internal/clearance/sweepObstacles";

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
}
