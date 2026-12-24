import { integrateMotionTrajectoryStepImplementation } from "../../internal/motion-trajectory/integrateMotionTrajectoryStepImplementation";
import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "../../internal/motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP";
import { integrateMotionTrajectoryDynamics } from "../../internal/motion-trajectory/integration/integrateMotionTrajectoryDynamics";
import type { IMotionTrajectoryFixed } from "../../internal/motion-trajectory/sampling/IMotionTrajectoryFixed";
import { prepareFixedMotionTrajectoryVector } from "../../internal/motion-trajectory/sampling/prepareFixedMotionTrajectoryVector";

/** Integrate a vector state and optional orientation on a shared clock. */
export namespace AutoMoviePhysicsTrajectory {
  /** Fixed-grid result with a reader for one body's state block. */
  export type IFixed = IMotionTrajectoryFixed;
  /** Default fixed integration interval in seconds. */
  export const STEP: number = MOTION_TRAJECTORY_INTEGRATION_STEP;
  export const integrate = integrateMotionTrajectoryDynamics;
  export const step = integrateMotionTrajectoryStepImplementation;
  /** Prepare a reader of one retained interval's state by its seconds, first component and component count. */
  export const prepareInterval = prepareFixedMotionTrajectoryVector;
}
