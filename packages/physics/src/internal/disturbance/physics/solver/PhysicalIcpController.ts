/** Types used by the disturbance solver. */
export namespace PhysicalIcpController {

  /** The controller's parameters. */
  export interface IParameters {
    /** The CoP feedback's weight along the plan's motion. */
    forwardWeight: number;

    /** Its weight across the motion. */
    lateralWeight: number;

    /** The total feedback's rate weight, before division by dt^2. */
    rateWeight: number;

    /** The CoP and CMP feedbacks' own rate weight, before division by dt^2. */
    copCmpRateWeight: number;

    /** K_p along the plan's motion. */
    kpParallel: number;

    /** K_p across it, and both ways while the plan is at rest. */
    kpOrthogonal: number;

    /** The integrator's gain K_i, per second. */
    ki: number;

    /** The dynamics task's weight. */
    dynamicsWeight: number;

    /** The pivot offset's weight, the angular-momentum minimization weight. */
    cmpWeight: number;

    /** Whether the CoP weights are divided by the gains' magnitude. */
    scaleWeightWithGain: boolean;

    /** The feedback direction task's weight; zero drops it. */
    directionWeight: number;

    /** How far inside the support the centre of pressure stays, metres. */
    safeCopDistance: number;

    /** The capture point error's dead band, metres. */
    deadband: number;

    /** Whether the smart integrator runs. */
    smartIntegrator: boolean;

    /** The speed under which the body is stuck, metres per second. */
    stuckThreshold: number;

    /** The total feedback's bound along the plan's motion, metres. */
    maxFeedbackParallel: number;

    /** Its bound across the motion, and both ways at rest, metres. */
    maxFeedbackOrthogonal: number;

    /** The total feedback's rate bound, metres per second. */
    maxFeedbackRate: number;

    /** The integral's leak ratio per second. */
    integralLeak: number;

    /** The integral's largest length, metres. */
    maxIntegral: number;
  }
}
