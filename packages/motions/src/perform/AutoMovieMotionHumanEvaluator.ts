
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanEvaluator, AutoMovieMotionHumanChannel, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { Sample } from "../internal/evaluator/Sample";
import { evaluatorPrepareRead } from "../internal/evaluator/evaluatorPrepareRead";
import { evaluatorPrepareSample } from "../internal/evaluator/evaluatorPrepareSample";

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
   * - A posture track writes its root and joints at the second, and its goals'
   *   track closes the goals it leaves, each from its prepared seed.
   * - A joint track writes its angles, or adds them.
   * - An aim track turns its chain toward its input, from its root to its last
   *   bone, each bone by its weight of the turn that remains.
   * - A limb track closes its limb on its wrist's or ankle's frame, by the law of
   *   cosines at its swivel and twist.
   * - A level track turns its bone so that its axis keeps a world direction.
   * - A compression track presses the chest wall.
   * - A prop track writes no joint, so this read passes over it.
   *
   * A track writes from its `start` to its `end`, excluding `end` except on
   * the motion's final second. A track whose weight is below 1 blends from
   * what lies beneath, a ball joint along its rotations. Angles that a blend,
   * a sum, an aim or a limb produces are clamped
   * into the body's range, and every joint into the ranges the motion's `limits`
   * narrow then. The posture's `limbs` is empty, since every limb's
   * joints are written.
   *
   * Nothing is planned or searched, and nothing is kept between reads. A posture
   * track's limbs take their closed form at prepared seeds; a leg's is continued
   * within one step of its own. The tracks write the returned posture in place.
   *
   * Use `AutoMovieMotionHumanPerformance` instead to read a whole film, which
   * gathers the live inputs of each second itself.
   *
   * Follows ozz-animation `744eb9d`, MIT: `src/animation/runtime/sampling_job.cc`
   * samples the tracks, `local_to_model_job.cc` places the bones once below them,
   * `ik_two_bone_job.cc` closes the limbs and `ik_aim_job.cc` aims a chain, in
   * the order of `samples/look_at/sample_look_at.cc`.
   *
   * Skill and seed change nothing here: preparation read them.
   *
   * @param body The body the motion was prepared for.
   * @param motion The motion.
   * @returns The reader at an action second, with the live inputs' frames, the
   *   channels read, all when absent, and the posture the tracks lie over, the
   *   rest pose at the origin when absent: the posture on the channels read;
   *   the others are not valid.
   */
  export function prepareRead(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
  ): (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    channels?: readonly AutoMovieMotionHumanChannel[],
    beneath?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    return evaluatorPrepareRead(body, motion);
  }

  /**
   * Prepare a reader of the posture and closed goals at an action second.
   *
   * Use the body the motion was prepared for. Set `still` when later tracks
   * leave the goals unchanged, so eligible leg fits can be reused. Pass `near`
   * to continue fits by posture slot. Reapply planted limbs after composing
   * the remaining tracks.
   */
  export function prepareSample(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
    still: boolean,
  ): Sample {
    return evaluatorPrepareSample(body, motion, still);
  }
}
