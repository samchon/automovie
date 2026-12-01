import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { evaluatePreparedTracks } from "./internal/evaluatePreparedTracks";

/**
 * Reads prepared motions. It is the one place a motion is evaluated, so no
 * command and no template holds code that runs while a motion plays.
 */
export namespace AutoMovieMotionHumanEvaluator {
  /**
   * Read a prepared motion's posture at one second.
   *
   * Call it once per subject and second and hand the posture to every reader.
   * The posture depends on the motion, the second and the live inputs alone, so
   * reads in any order are equal.
   *
   * The tracks are evaluated in the motion's order, each over those before it:
   *
   * - A root track places the body.
   * - A joint track writes its angles, or adds them.
   * - An aim track turns its chain toward its input, from its root to its last
   *   bone, each bone by its weight of the turn that remains.
   * - A limb track closes its limb on its wrist's or ankle's frame, by the law of
   *   cosines at its swivel and twist.
   * - A prop track writes no joint, so this read passes over it.
   *
   * A track writes from its `from` to its `to`, both included. A track whose
   * weight is below 1 blends from what lies beneath, a ball joint along its
   * rotations. Angles that a blend, a sum, an aim or a limb produces are clamped
   * into the body's range, and every joint into the ranges the motion's `limits`
   * narrow then. The posture's `limbs` is empty, since every limb's
   * joints are written.
   *
   * Nothing is solved, fitted or searched, and nothing is kept between reads.
   *
   * Follows ozz-animation `744eb9d`, MIT: `src/animation/runtime/sampling_job.cc`
   * samples the tracks, `local_to_model_job.cc` places the bones once below them,
   * `ik_two_bone_job.cc` closes the limbs and `ik_aim_job.cc` aims a chain, in
   * the order of `samples/look_at/sample_look_at.cc`.
   *
   * Skill and seed change nothing here: preparation read them.
   *
   * @param props The motion, the body, the second and the live inputs' frames.
   * @returns The posture on the channels read; the others are not valid.
   */
  export function sample(
    props: IAutoMovieMotionHumanEvaluator.ISample,
  ): IAutoMovieMotionHumanPosture {
    return evaluatePreparedTracks(props, {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    });
  }
}
