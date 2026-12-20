import { integrateMotionTrajectoryStepImplementation } from "../../internal/motion-trajectory/integrateMotionTrajectoryStepImplementation";
import { integrateMotionTrajectoryDynamics } from "../../internal/motion-trajectory/integration/integrateMotionTrajectoryDynamics";

/** Integrate a vector state and optional orientation on a shared clock. */
export namespace AutoMoviePhysicsTrajectory {
  export const integrate = integrateMotionTrajectoryDynamics;
  export const step = integrateMotionTrajectoryStepImplementation;
}
