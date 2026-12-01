import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareFindEnteredHumanSegment } from "./findEnteredHumanSegment";
import type { IHumanFrame } from "./IHumanFrame";

/*
 * A person at a film second: what the last action entered shows. It is the only
 * place a performance evaluates a person, and it keeps nothing between reads.
 *
 * Past the end of the person's last action the body holds that action's final
 * pose: the film can outlast it. An action chosen through the entry allowance
 * is shown from its entry, where its transition and its holds apply, never a
 * hair before it.
 */
export function prepareReadHumanFrame(
  person: prepareReadHumanFrame.IPerson,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanComposed.INear,
  entering?: number,
) => IHumanFrame {
  const { body } = person.performer;
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  const entered: (t: number) => prepareReadHumanFrame.ISegment | undefined =
    prepareFindEnteredHumanSegment(person.segments);
  const standing: Pick<IHumanFrame, "posture" | "pose"> = {
    posture: {
      ...person.initial,
      joints: Object.assign(
        {},
        ...person.standing.joints.map(
          (
            joint: IAutoMovieJointPose,
          ): IAutoMovieMotionHumanPosture["joints"] => ({
            [joint.bone]: [
              joint.flexion ?? 0,
              joint.abduction ?? 0,
              joint.twist ?? 0,
            ],
          }),
        ),
      ),
    },
    pose: person.standing,
  };
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    near?: IAutoMovieMotionHumanComposed.INear,
    entering?: number,
  ): IHumanFrame => {
    const shown: number = Math.min(
      t,
      person.segments.at(-1)?.end ?? Infinity,
    );
    person.ready?.(shown);
    const segment: prepareReadHumanFrame.ISegment | undefined = entered(shown);
    if (segment === undefined)
      return { time: shown, ...standing, fits: undefined };
    const time: number = Math.max(shown, segment.entryTime);
    const { posture, fits }: IAutoMovieMotionHumanComposed.IShown =
      segment.composed.read(time, channels, near, entering);
    return { time, posture, pose: posed(posture), fits };
  };
}

export namespace prepareReadHumanFrame {
  /* What a read takes of a placed action. */
  export type ISegment = Pick<
    IAutoMovieMotionHumanSegment,
    "entryTime" | "end" | "composed"
  >;

  /* What a read takes of a person. */
  export interface IPerson
    extends Pick<
      IAutoMovieMotionHumanSegment.IPerson,
      "performer" | "initial" | "standing" | "ready"
    > {
    /* The placed actions. */
    segments: readonly ISegment[];
  }
}

/*
 * A posture whose joints are all written, as a pose.
 */
export function preparePosedHumanFrame({
  skeleton: { id },
}: IAutoMovieMotionHumanBody): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMoviePose {
  return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose => ({
    skeleton: id,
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
  });
}
