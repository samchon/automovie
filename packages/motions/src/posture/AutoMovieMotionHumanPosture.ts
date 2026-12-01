import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { displayHumanPosture } from "./internal/displayHumanPosture";

/**
 * Read the pose a posture shows on a body, outside a performance.
 *
 * A posture holds a root, set joints and limb goals; a pose holds every rig
 * bone's angles. Use this owner where a law needs a posture's bones in its own
 * geometry while it prepares, such as a jump's take-off and landing postures or
 * a body's colliders over an obstacle. Inside a running performance, read the
 * displayed pose from the performance instead.
 */
export namespace AutoMovieMotionHumanPosture {
  /**
   * The pose a performance displays for a posture: its goals fitted, every
   * joint clamped into the body's range of motion, then each planted limb
   * fitted again on the clamped pose, so a planted foot or hand stays on its
   * contact.
   *
   * Use it to read where a key posture puts the body's bones and colliders as
   * the viewer will show them. `AutoMovieMotionHumanPose.resolve` gives the
   * pose before the clamp and the planted refit; prefer it only where the
   * clamp must not apply, such as when measuring how far a goal leaves the
   * range.
   *
   * Inputs: `body`, the performer's body (`AutoMovieMotionHumanBody.create`);
   * `base`, a pose whose joints stand for the bones the posture neither sets
   * nor solves, clinical zero when absent (its root is ignored); then
   * `posture`, the posture, its limb goals with `planted: true` refitted last.
   *
   * Result: a fresh pose with every rig bone and the root. Each joint lies in
   * the body's range of motion. A limb goal beyond its limb's reach is fitted
   * as near as the limb reaches, so read the result back where the reach
   * matters. It throws no refusal; skill and seed change nothing here.
   *
   * Source: the goals by the closed-form two-bone fit on each goal's bend
   * hint (Tolani, Goswami and Badler 2000), then the range clamp, then the
   * planted limbs' fit after the clamp, the order ozz-animation's foot IK
   * sample applies (ozz-animation 744eb9d,
   * `samples/foot_ik/sample_foot_ik.cc`).
   *
   * @example
   *   const landing = AutoMovieMotionHumanPosture.prepareDisplay(body)({
   *     ...stance,
   *     limbs: {
   *       leftLeg: { point: leftHeel, planted: true },
   *       rightLeg: { point: rightHeel, planted: true },
   *     },
   *   });
   *
   * @param body The performer's body.
   * @param base The pose for unset bones; clinical zero when absent.
   * @returns The reader of the displayed pose at a posture.
   */
  export function prepareDisplay(
    body: IAutoMovieMotionHumanBody,
    base?: IAutoMoviePose,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
    return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose =>
      displayHumanPosture(body, posture, base);
  }
}
