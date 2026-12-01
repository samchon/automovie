import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPreparedPostureClosed } from "./internal/IPreparedPostureClosed";
import type { IPreparedPostureLaid } from "./internal/IPreparedPostureLaid";
import type { IPreparedPostureSolved } from "./internal/IPreparedPostureSolved";
import type { IPreparedPostureSolver } from "./internal/IPreparedPostureSolver";
import { closePreparedPosture } from "./internal/closePreparedPosture";
import { layPreparedAim } from "./internal/layPreparedAim";
import { layPreparedCompression } from "./internal/layPreparedCompression";
import { layPreparedJoint } from "./internal/layPreparedJoint";
import { layPreparedLevel } from "./internal/layPreparedLevel";
import { layPreparedLimb } from "./internal/layPreparedLimb";
import { layPreparedPosture } from "./internal/layPreparedPosture";
import { layPreparedRoot } from "./internal/layPreparedRoot";
import { plantPreparedPosture } from "./internal/plantPreparedPosture";
import { readsPreparedTrack } from "./internal/readsPreparedTrack";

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
   * A track writes from its `from` to its `to`, both included. A track whose
   * weight is below 1 blends from what lies beneath, a ball joint along its
   * rotations. Angles that a blend, a sum, an aim or a limb produces are clamped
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
   * @param props The motion, the body, the second and the live inputs' frames.
   * @returns The posture on the channels read; the others are not valid.
   */
  export function sample(
    props: IAutoMovieMotionHumanEvaluator.ISample,
    solver?: IPreparedPostureSolver,
  ): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = {
      ...(props.beneath ?? {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
      }),
      joints: { ...props.beneath?.joints },
      limbs: {},
    };
    const laid: IPreparedPostureLaid[] = [];
    const closed: IPreparedPostureClosed[] = [];
    const solved: IPreparedPostureSolved[] = [];
    // The body before a transition's offsets, on which a posture's goals
    // close; none where no offset is laid over a posture.
    let bare: IAutoMovieMotionHumanPosture | undefined;
    for (const track of props.motion.tracks) {
      if (!readsPreparedTrack(props, track)) continue;
      switch (track.type) {
        case "posture":
          laid[track.slot] = layPreparedPosture(props, posture, track);
          break;
        case "goals": {
          const open: IPreparedPostureLaid | undefined = laid[track.slot];
          if (open === undefined) break;
          if (track.fits !== undefined)
            closed.push(
              ...closePreparedPosture(props, posture, open, track.fits, bare),
            );
          else if (solver !== undefined)
            solved.push(...solver.close(props, posture, open, bare));
          break;
        }
        case "root":
          layPreparedRoot(props, posture, track);
          break;
        case "joint":
          if (
            track.transition === true &&
            bare === undefined &&
            laid.length !== 0
          )
            bare = { ...posture, joints: { ...posture.joints } };
          layPreparedJoint(props, posture, track);
          break;
        case "aim":
          layPreparedAim(props, posture, track);
          break;
        case "level":
          layPreparedLevel(props, posture, track);
          break;
        case "limb":
          layPreparedLimb(props, posture, track);
          break;
        case "compression":
          layPreparedCompression(props, posture, track);
          break;
        case "prop":
          break;
      }
    }
    for (const limbs of closed) plantPreparedPosture(props, posture, limbs);
    for (const limbs of solved) solver!.plant(props, posture, limbs);
    return posture;
  }
}
