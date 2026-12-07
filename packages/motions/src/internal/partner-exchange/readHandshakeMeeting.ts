import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionMeeting,
  IAutoMovieResolveMutualGoal,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HUMAN_SEATED_REACH_SPINE } from "../seated-reach/HUMAN_SEATED_REACH_SPINE";
import { measureHumanSeatedReachNeed } from "../seated-reach/measureHumanSeatedReachNeed";
import { HANDSHAKE_MEETING_ROLE } from "./HANDSHAKE_MEETING_ROLE";
import type { IHandshakeMeetingRead } from "./IHandshakeMeetingRead";
import type { IHandshakeMeetingReadContext } from "./IHandshakeMeetingReadContext";
import type { IHandshakeMeetingReadPhases } from "./IHandshakeMeetingReadPhases";
import { createHandshakeMeetingKind } from "./createHandshakeMeetingKind";

/**
 * One partner's reading of the shared meeting.
 *
 * @param context The partner's action context.
 * @param side The shaking hand.
 * @param phases The pump's amplitude, metres, and the shake's seconds.
 * @param arm The acting arm of a partner for the mutual goal.
 * @returns The point, this partner's finger line and its lean.
 */
export function readHandshakeMeeting(
  context: IAutoMovieMotionHumanActionContext<IHandshakeMeetingReadContext>,
  side: AutoMovieHumanSide,
  phases: IHandshakeMeetingReadPhases,
  arm: (
    body: IAutoMovieMotionHumanBody,
  ) => (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide,
): IHandshakeMeetingRead {
  const shared: IAutoMovieMotionMeeting = context.meeting(
    createHandshakeMeetingKind({
      side,
      pump: phases.pump,
      shake: phases.shake,
      arm,
    }),
    HANDSHAKE_MEETING_ROLE,
    { role: HANDSHAKE_MEETING_ROLE, subject: context.params.partner },
  );
  const placed: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint(shared.frame);
  const point: IAutoMovieVector3 = placed(shared.contacts.meet!);
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    placed(shared.contacts.along!),
    point,
  );
  const seated: boolean = context.entry.supports.some(
    (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
      support.kind === "seat",
  );
  const requested: readonly AutoMovieHumanoidBone[] = [
    `${side}UpperArm`,
    ...(seated
      ? ([
          "hips",
          "chest",
          "neck",
          "leftUpperLeg",
          "leftLowerLeg",
          ...HUMAN_SEATED_REACH_SPINE,
        ] as const)
      : []),
  ];
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    context.body,
    requested,
  )(context.entry.pose);
  const upperArm: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const shoulder: IAutoMovieVector3 = bones[upperArm]!.worldPosition;
  return {
    meeting: {
      point,
      fingers:
        shared.roles[0]?.subject === context.subject
          ? along
          : AutoMovieEngineVector3.scale(along, -1),
    },
    lean: measureHumanSeatedReachNeed(
      {
        name: HANDSHAKE_MEETING_ROLE,
        subject: context.subject,
        body: context.body,
        posture: context.entry.posture,
        bones,
        seated,
      },
      shoulder,
      point,
      arm(context.body)(shoulder).limit,
    ),
  };
}
