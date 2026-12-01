import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanEvaluator } from "../AutoMovieMotionHumanEvaluator";
import { findEnteredHumanSegment } from "./findEnteredHumanSegment";
import type { IHumanFrame } from "./IHumanFrame";
import type { IPreparedPostureSolver } from "./IPreparedPostureSolver";
import { PREPARED_POSTURE_SOLVER } from "./PREPARED_POSTURE_SOLVER";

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
  person.ready?.(seconds);
  const segment: IAutoMovieMotionHumanSegment | undefined =
    findEnteredHumanSegment(person.segments, seconds);
  const at: number =
    segment === undefined ? seconds : Math.max(seconds, segment.entryTime);
  const posture: IAutoMovieMotionHumanPosture =
    segment === undefined
      ? person.initial
      : evaluate(person, segment, at, channels);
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
    "performer" | "segments" | "initial" | "ready" | "resolving"
  >;
}

/*
 * A composed motion at a film second. A live frame of the body itself is read
 * on what the tracks that read no such frame make of it, so it forms no cycle.
 */
function evaluate(
  person: readHumanFrame.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  seconds: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
): IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const composed: IAutoMovieMotionHumanComposed = segment.composed;
  const local: number = seconds - segment.context.start;
  const others: readonly (IAutoMovieMotionFrameSample | undefined)[] =
    composed.inputs.map(
      (
        input: IAutoMovieMotionHumanComposed.IInput,
      ): IAutoMovieMotionFrameSample | undefined =>
        input.own || !live(input, seconds) ? undefined : input.sample(local),
    );
  // While the performance is prepared an act may hold no fits yet: its goals
  // are then solved at the second the preparation reads.
  const solver: IPreparedPostureSolver | undefined =
    person.resolving === true ? PREPARED_POSTURE_SOLVER : undefined;
  function before(at: number): IAutoMovieMotionHumanPosture {
    return AutoMovieMotionHumanEvaluator.sample({
      motion: composed.free,
      body,
      seconds: segment.context.start + at,
      inputs: others,
    }, solver);
  }
  return AutoMovieMotionHumanEvaluator.sample({
    motion: composed.motion,
    body,
    seconds,
    inputs: composed.inputs.map(
      (
        input: IAutoMovieMotionHumanComposed.IInput,
        i: number,
      ): IAutoMovieMotionFrameSample | undefined =>
        input.own && live(input, seconds)
          ? input.sample(local, before)
          : others[i],
    ),
    ...(channels === undefined ? {} : { channels }),
  }, solver);
}

/*
 * Whether a track reads an input at a film second.
 */
function live(
  input: IAutoMovieMotionHumanComposed.IInput,
  seconds: number,
): boolean {
  return input.spans.some(
    ([from, to]: readonly [number, number]): boolean =>
      from <= seconds && seconds <= to,
  );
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
