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
  IAutoMovieVector3,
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
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of person.standing.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const standing: Pick<IHumanFrame, "posture" | "pose"> = {
    posture: { ...person.initial, joints },
    pose: person.standing,
  };
  return prepareReadHumanDisplay(
    person,
    (time, segment, channels, near, entering): IHumanFrame => {
      if (segment === undefined) return { time, ...standing, fits: undefined };
      const { posture, fits }: IAutoMovieMotionHumanComposed.IShown =
        segment.composed.read(time, channels, near, entering);
      return { time, posture, pose: posed(posture), fits };
    },
  );
}

/* Bind the display clock, including placement that can settle during a read. */
function prepareReadHumanDisplay<Sample>(
  person: prepareReadHumanFrame.IPerson,
  read: (
    time: number,
    segment: prepareReadHumanFrame.ISegment | undefined,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
  ) => Sample,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanComposed.INear,
  entering?: number,
) => Sample {
  const placed: (t: number) => prepareReadHumanFrame.ISegment | undefined =
    prepareFindEnteredHumanSegment(person.segments);
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    near?: IAutoMovieMotionHumanComposed.INear,
    entering?: number,
  ): Sample => {
    const settled: prepareReadHumanFrame.IPerson["entered"] = person.entered;
    const entered: (t: number) => prepareReadHumanFrame.ISegment | undefined =
      settled ?? placed;
    const clamped: number = Math.min(
      t,
      person.segments.at(-1)?.end ?? Infinity,
    );
    const at: prepareReadHumanFrame.ISegment | undefined = entered(clamped);
    const shown: number = at?.composed.representative(clamped) ?? clamped;
    person.ready?.(shown);
    const segment: prepareReadHumanFrame.ISegment | undefined =
      settled === undefined
        ? (person.entered ?? placed)(shown)
        : shown === clamped ||
            (at !== undefined && at.entryTime <= shown && shown <= clamped)
          ? at
          : settled(shown);
    const time: number =
      segment === undefined ? shown : Math.max(shown, segment.entryTime);
    return read(time, segment, channels, near, entering);
  };
}

export namespace prepareReadHumanFrame {
  /** Read a displayed root position without building a canonical pose. */
  export function position(person: IPerson): (t: number) => IAutoMovieVector3 {
    const standing: IAutoMovieVector3 = person.initial.root;
    const channels: readonly AutoMovieMotionHumanChannel[] = ["root"];
    return prepareReadHumanDisplay(person, (time, segment): IAutoMovieVector3 =>
      segment === undefined
        ? standing
        : segment.composed.read(time, channels).posture.root,
    );
  }

  /* What a read takes of a placed action. */
  export type ISegment = Pick<
    IAutoMovieMotionHumanSegment,
    "entryTime" | "end" | "composed"
  >;

  /* What a read takes of a person. */
  export interface IPerson
    extends Pick<
      IAutoMovieMotionHumanSegment.IPerson,
      "performer" | "initial" | "standing" | "ready" | "entered"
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
