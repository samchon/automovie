import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanEvaluator } from "../AutoMovieMotionHumanEvaluator";
import { findEnteredHumanSegment } from "./findEnteredHumanSegment";
import type { IHumanFrame } from "./IHumanFrame";
import { readsOwnFrame } from "./readsOwnFrame";

/*
 * A person at a film second: the composed motion of the last action entered,
 * read once through the one evaluator. It is the only place a performance
 * evaluates a person, and it keeps nothing between reads.
 */
export function readHumanFrame(
  person: readHumanFrame.IPerson,
  seconds: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
): IHumanFrame {
  const segment: IAutoMovieMotionHumanSegment | undefined =
    findEnteredHumanSegment(person.segments, seconds);
  const at: number =
    segment === undefined ? seconds : Math.max(seconds, segment.entryTime);
  const posture: IAutoMovieMotionHumanPosture =
    segment === undefined
      ? person.initial
      : evaluate(person, segment, segment.composed, at, channels);
  return {
    seconds: at,
    posture,
    pose: posed(person.performer.body, posture),
  };
}

export namespace readHumanFrame {
  /* What a read takes of a person. */
  export type IPerson = Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "segments" | "initial"
  >;
}

/*
 * A motion at a film second. A live frame of the body itself is read on what
 * the tracks that read no such frame make of it, so it forms no cycle.
 */
function evaluate(
  person: readHumanFrame.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  motion: IAutoMovieMotionHumanPrepared,
  seconds: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
): IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const live: readonly IAutoMovieMotionHumanPreparedInput[] =
    motion.inputs.filter(
      (input: IAutoMovieMotionHumanPreparedInput): boolean =>
        motion.tracks.some(
          (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
            "input" in track &&
            track.input === input.name &&
            track.from <= seconds &&
            seconds <= track.to,
        ),
    );
  const own: readonly IAutoMovieMotionHumanPreparedInput[] = live.filter(
    (input: IAutoMovieMotionHumanPreparedInput): boolean =>
      readsOwnFrame(input.target, person.performer.subject),
  );
  function read(
    input: IAutoMovieMotionHumanPreparedInput,
    before?: (local: number) => IAutoMovieMotionHumanPosture,
  ): [string, IAutoMovieMotionFrameSample] {
    return [
      input.name,
      AutoMovieMotionHumanFrame.sample(segment.context, {
        target: input.target,
        seconds: seconds - segment.context.start,
        ...(input.delay === undefined ? {} : { delay: input.delay }),
        ...(before === undefined ? {} : { before }),
      }),
    ];
  }
  const others: Readonly<Record<string, IAutoMovieMotionFrameSample>> =
    Object.fromEntries(
      live
        .filter(
          (input: IAutoMovieMotionHumanPreparedInput): boolean =>
            !own.includes(input),
        )
        .map(
          (
            input: IAutoMovieMotionHumanPreparedInput,
          ): [string, IAutoMovieMotionFrameSample] => read(input),
        ),
    );
  if (own.length === 0)
    return AutoMovieMotionHumanEvaluator.sample({
      motion,
      body,
      seconds,
      inputs: others,
      ...(channels === undefined ? {} : { channels }),
    });
  const free: IAutoMovieMotionHumanPrepared = {
    ...motion,
    tracks: motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        !("input" in track) ||
        !own.some(
          (input: IAutoMovieMotionHumanPreparedInput): boolean =>
            input.name === track.input,
        ),
    ),
  };
  function before(local: number): IAutoMovieMotionHumanPosture {
    return AutoMovieMotionHumanEvaluator.sample({
      motion: free,
      body,
      seconds: segment.context.start + local,
      inputs: others,
    });
  }
  return AutoMovieMotionHumanEvaluator.sample({
    motion,
    body,
    seconds,
    inputs: {
      ...others,
      ...Object.fromEntries(
        own.map(
          (
            input: IAutoMovieMotionHumanPreparedInput,
          ): [string, IAutoMovieMotionFrameSample] => read(input, before),
        ),
      ),
    },
    ...(channels === undefined ? {} : { channels }),
  });
}

/*
 * A posture whose joints are all written, as a pose.
 */
function posed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMoviePose {
  return {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: (Object.keys(posture.joints) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const [flexion, abduction, twist] = posture.joints[bone]!;
        return { bone, flexion, abduction, twist };
      },
    ),
  };
}
