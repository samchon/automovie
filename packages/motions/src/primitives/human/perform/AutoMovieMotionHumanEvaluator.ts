import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { Sample } from "../../../internal/evaluator/Sample";
import { evaluatorPrepareRead } from "../../../internal/evaluator/evaluatorPrepareRead";
import { evaluatorPrepareSample } from "../../../internal/evaluator/evaluatorPrepareSample";

/**
 * Reads prepared motions. It is the one place a motion is evaluated, so no
 * command and no template holds code that runs while a motion plays.
 */
export namespace AutoMovieMotionHumanEvaluator {
  /**
   * Read a prepared motion's posture at one second.
   *
   * Call it once per subject and second and share the posture. It depends on
   * the motion, second and live inputs alone, so reads in any order are equal.
   * Tracks apply in the motion's order, each over those before:
   *
   * - A root track places the body.
   * - A posture track writes its root and joints; its goals' track closes
   *   the goals it leaves, each from its prepared seed.
   * - A joint track writes or adds its angles.
   * - An aim track turns its chain toward its input, from its root to its
   *   last bone, each bone by its weight of the remaining turn.
   * - A limb track closes its limb on the wrist's or ankle's frame by the law
   *   of cosines at its swivel and twist.
   * - A level track keeps its bone's axis on a world direction.
   * - A compression track presses the chest wall.
   * - A prop track writes no joint.
   *
   * A track writes over [`start`, `end`), including `end` only on the final
   * second. A weight below 1 blends from beneath, ball joints along their
   * rotations. Blended, summed, aimed and limb angles are clamped into the
   * body's range, and every joint into the ranges the motion's `limits`
   * narrow then. The posture's `limbs` is empty, since every limb's joints
   * are written. Nothing is planned, searched or kept between reads; a
   * posture track's limbs take their closed form at prepared seeds, a leg's
   * continued within one step of its own. The returned posture is written in
   * place. To read a whole film, use `AutoMovieMotionHumanPerformance`, which
   * gathers each second's live inputs itself.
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
