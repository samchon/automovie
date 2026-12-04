import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../internal/action-channels/motionHumanChannel";
import type { IPreparedPostureClosed } from "../internal/prepared-track-sampling/IPreparedPostureClosed";
import type { IPreparedPostureLaid } from "../internal/prepared-track-sampling/IPreparedPostureLaid";
import { prepareClosePreparedPosture } from "./internal/prepareClosePreparedPosture";
import { prepareLayPreparedAim } from "../internal/prepared-track-sampling/prepareLayPreparedAim";
import { prepareLayPreparedCompression } from "../internal/prepared-track-sampling/prepareLayPreparedCompression";
import { prepareLayPreparedLevel } from "../internal/prepared-track-sampling/prepareLayPreparedLevel";
import { prepareLayPreparedLimb } from "../internal/prepared-track-sampling/prepareLayPreparedLimb";
import { prepareLayPreparedPosture } from "./internal/prepareLayPreparedPosture";
import { prepareLayPreparedRoot } from "../internal/prepared-track-sampling/prepareLayPreparedRoot";
import { preparePlantPreparedPosture } from "../internal/prepared-track-sampling/preparePlantPreparedPosture";
import { prepareReadsPreparedTrack } from "../internal/prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedJoint } from "../internal/prepared-track-sampling/prepareWritePreparedJoint";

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
    const sample: Sample = prepareEvaluation(
      body,
      motion,
      false,
      motion.end === Infinity ? undefined : motion.end,
    );
    const plant: ReturnType<typeof preparePlantPreparedPosture> =
      preparePlantPreparedPosture(body);
    return (
      t: number,
      inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
      channels?: readonly AutoMovieMotionHumanChannel[],
      beneath?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const { posture, closed }: IHumanEvaluated = sample(
        t,
        inputs,
        channels,
        beneath,
      );
      return plant(posture, closed, true).posture;
    };
  }

  /*
   * The tracks' posture at an action second, and the goals closed under it,
   * whose planted limbs are still to be placed again over what was laid since.
   * Parameter body: The body the motion was prepared for.
   * Parameter motion: The motion.
   * Parameter still: Whether nothing is laid over the postures' goals.
   * Returns: The reader at an action second, with the live inputs' frames, the
   * channels read, the posture beneath and what each posture's fits continue,
   * by its slot.
   */
  export function prepareSample(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
    still: boolean,
  ): Sample {
    return prepareEvaluation(body, motion, still);
  }
}

type Sample = (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  channels?: readonly AutoMovieMotionHumanChannel[],
  beneath?: IAutoMovieMotionHumanPosture,
  near?: Near,
) => IHumanEvaluated;

/* Bind the tracks and each aim's joint-frame dependencies before reading. */
function prepareEvaluation(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  still: boolean,
  terminal?: number,
): Sample {
  const steps: readonly IStep[] = prepareSteps(body, motion, still, terminal);
  const coupled: boolean = steps.some(
    (step: IStep): boolean => step.dependencies !== undefined,
  );
  return (t, inputs, channels, beneath, near): IHumanEvaluated => {
    let read: IRead = {
      posture: {
        ...(beneath ?? {
          root: { x: 0, y: 0, z: 0 },
          yaw: 0,
          pitch: 0,
          roll: 0,
        }),
        joints: { ...beneath?.joints },
        limbs: {},
      },
      laid: [],
      closed: [],
    };
    if (channels !== undefined && coupled) {
      for (const { lay } of projectedSteps(steps, t, channels))
        read = lay(read, t, inputs, near);
    } else {
      for (const { reads, lay } of steps)
        if (reads(t, channels)) read = lay(read, t, inputs, near);
    }
    return { posture: read.posture, closed: read.closed };
  };
}

/*
 * An aim needs the pose before its write, including the terminal bone's
 * ancestors. Walk the selected tracks backward to keep those dependencies
 * only before the active aim, then execute them in their prepared order.
 */
function projectedSteps(
  steps: readonly IStep[],
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[],
): readonly IStep[] {
  const selected: IStep[] = [];
  const demand: AutoMovieMotionHumanChannel[] = [...channels];
  for (let i: number = steps.length - 1; i >= 0; --i) {
    const step: IStep = steps[i]!;
    if (!step.reads(t, demand)) continue;
    selected.push(step);
    if (step.dependencies === undefined) continue;
    for (const channel of step.dependencies)
      if (!demand.includes(channel)) demand.push(channel);
  }
  return selected.reverse();
}

/*
 * What the tracks of a motion show at a second.
 */
interface IHumanEvaluated {
  /* The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /* The goals closed under it, in the tracks' order. */
  closed: readonly IPreparedPostureClosed[];
}

/*
 * What each posture's fits continue, by its slot.
 */
type Near = readonly IAutoMovieMotionHumanResolveHumanPosture.INear[];

/*
 * What the tracks so far show at a second.
 */
interface IRead extends IHumanEvaluated {
  /* What each posture track laid, by its slot. */
  laid: readonly (IPreparedPostureLaid | undefined)[];
}

/*
 * One track, prepared.
 */
interface IStep {
  /* Whether a read needs it. */
  reads: ReturnType<typeof prepareReadsPreparedTrack>;

  /* Channels containing joints the aim's terminal frame depends on. */
  dependencies?: readonly AutoMovieMotionHumanChannel[];

  /* What it lays over the tracks so far. */
  lay: Lay;
}

/*
 * What a track lays over the tracks so far.
 */
type Lay = (
  read: IRead,
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  near: Near | undefined,
) => IRead;

/*
 * A motion's tracks, in its order.
 */
function prepareSteps(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  still: boolean,
  terminal?: number,
): IStep[] {
  const postures: IAutoMovieMotionHumanPreparedPosture[] = [];
  const steps: IStep[] = [];
  for (const track of motion.tracks) {
    if (track.type === "posture") postures[track.slot] = track;
    const lay: Lay | undefined = prepareStep(
      body,
      track,
      track.type === "goals" ? postures[track.slot] : undefined,
      still,
    );
    if (lay === undefined) continue;
    steps.push({
      reads: prepareReadsPreparedTrack(track, terminal),
      lay,
      ...(track.type === "aim"
        ? { dependencies: aimDependencies(body, track.chain.at(-1)!.bone) }
        : {}),
    });
  }
  return steps;
}

/* The same ancestor walk as the aim's sparse forward kinematics. */
function aimDependencies(
  body: IAutoMovieMotionHumanBody,
  tip: AutoMovieHumanoidBone,
): readonly AutoMovieMotionHumanChannel[] {
  const channels: AutoMovieMotionHumanChannel[] = [];
  for (
    let bone: AutoMovieHumanoidBone | null = tip;
    bone !== null;
    bone = body.bones[AutoMovieEngineBoneIndex[bone]]!.parent
  ) {
    const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
    if (!channels.includes(channel)) channels.push(channel);
  }
  return channels;
}

/*
 * What a track lays over the tracks so far; none for a track that writes
 * nothing of the body.
 */
function prepareStep(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedTrack,
  open: IAutoMovieMotionHumanPreparedPosture | undefined,
  still: boolean,
): Lay | undefined {
  switch (track.type) {
    case "posture": {
      const { slot }: IAutoMovieMotionHumanPreparedPosture = track;
      const lay: ReturnType<typeof prepareLayPreparedPosture> =
        prepareLayPreparedPosture(body, track);
      return (read: IRead, t: number): IRead => {
        const { posture, laid } = lay(t, read.posture);
        const list: (IPreparedPostureLaid | undefined)[] = [...read.laid];
        list[slot] = laid;
        return { ...read, posture, laid: list };
      };
    }
    case "goals": {
      if (open === undefined) return undefined;
      const { slot }: IAutoMovieMotionHumanPreparedPosture = open;
      const close: ReturnType<typeof prepareClosePreparedPosture> =
        prepareClosePreparedPosture(body, open, track.fits, still);
      return (
        read: IRead,
        t: number,
        _: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
        near: Near | undefined,
      ): IRead => {
        const laid: IPreparedPostureLaid | undefined = read.laid[slot];
        if (laid === undefined) return read;
        const { posture, closed } = close(t, read.posture, laid, near?.[slot]);
        return {
          ...read,
          posture,
          closed:
            closed === undefined ? read.closed : [...read.closed, closed],
        };
      };
    }
    case "root": {
      const lay: ReturnType<typeof prepareLayPreparedRoot> =
        prepareLayPreparedRoot(track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "joint": {
      const write: ReturnType<typeof prepareWritePreparedJoint> =
        prepareWritePreparedJoint(body, track);
      return (read: IRead, t: number): IRead => {
        write(t, read.posture.joints);
        return read;
      };
    }
    case "aim": {
      const lay: ReturnType<typeof prepareLayPreparedAim> =
        prepareLayPreparedAim(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "level": {
      const lay: ReturnType<typeof prepareLayPreparedLevel> =
        prepareLayPreparedLevel(body, track);
      return (read: IRead, t: number): IRead => {
        lay(t, read.posture);
        return read;
      };
    }
    case "limb": {
      const lay: ReturnType<typeof prepareLayPreparedLimb> =
        prepareLayPreparedLimb(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "compression": {
      const lay: ReturnType<typeof prepareLayPreparedCompression> =
        prepareLayPreparedCompression(body, track);
      return (read: IRead, t: number, inputs): IRead => ({
        ...read,
        posture: lay(t, inputs, read.posture),
      });
    }
    case "prop":
      return undefined;
  }
}
