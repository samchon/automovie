import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolveMutualGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineCompositionPose } from "@automovie/engine";
import type { IHandoverGoal } from "./IHandoverGoal";
import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { meetHumanSeatedReachGoal } from "../seated-reach/meetHumanSeatedReachGoal";
import { HANDOVER_GIVER_ROLE } from "./HANDOVER_GIVER_ROLE";
import { HANDOVER_RECEIVER_ROLE } from "./HANDOVER_RECEIVER_ROLE";
import { prepareHandoverGoal } from "./prepareHandoverGoal";
import { prepareHandshakeArm } from "./prepareHandshakeArm";

/**
 * The meeting kind of a handover.
 * Parameter props: Each partner's acting hand, the prop with its frame at the
 * start and the receiving grip, and the exchange share.
 * Returns: The kind: the contact `meet`, where the receiving grip is handed
 * over.
 */
export function createHandoverMeetingKind(props: IKindProps): IAutoMovieMotionMeetingKind {
  // The exchange share is fixed by the handover; the partners come with the
  // roles.
  const goalOf: ReturnType<typeof prepareHandoverGoal> = prepareHandoverGoal(props.exchange);
  const aimed: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  function person(
    role: IAutoMovieMotionMeetingRole,
  ): IAutoMovieMotionHumanHandover.IPerson {
    return {
      body: role.body,
      side: role.name === HANDOVER_GIVER_ROLE ? props.giver : props.receiver,
      bones: role.bones,
    };
  }
  return {
    name: "handover",
    roles: [HANDOVER_GIVER_ROLE, HANDOVER_RECEIVER_ROLE],
    contacts: { meet: HUMAN_TARGET_DEFAULTS.ahead },
    place: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): Record<string, IAutoMovieVector3> => {
      const giver: IAutoMovieMotionMeetingRole = roles.find(
        (r: IAutoMovieMotionMeetingRole): boolean => r.name === HANDOVER_GIVER_ROLE,
      )!;
      const receiver: IAutoMovieMotionMeetingRole = roles.find(
        (r: IAutoMovieMotionMeetingRole): boolean => r.name === HANDOVER_RECEIVER_ROLE,
      )!;
      const giverPerson: IAutoMovieMotionHumanHandover.IPerson =
        person(giver);
      const receiverPerson: IAutoMovieMotionHumanHandover.IPerson =
        person(receiver);
      const inputs: IHandoverGoal = goalOf(giverPerson, receiverPerson)({
        giver: giverPerson,
        receiver: receiverPerson,
        prop: props.prop,
        frame: props.frame,
        handle: props.handle,
      });
      const mutual: ReturnType<
        typeof AutoMovieEngineCompositionPose.prepareMutualGoal
      > = AutoMovieEngineCompositionPose.prepareMutualGoal(inputs);
      return {
        meet: meetHumanSeatedReachGoal(
          [giver, receiver],
          [inputs.a, inputs.b],
          (
            a: IAutoMovieResolveMutualGoal.ISide,
            b: IAutoMovieResolveMutualGoal.ISide,
          ): IAutoMovieVector3 => mutual(a.shoulder, b.shoulder).point,
        ),
      };
    },
    timing: (
      role: IAutoMovieMotionMeetingRole,
    ): IAutoMovieMotionMeetingTiming => {
      const side: AutoMovieHumanSide =
        role.name === HANDOVER_GIVER_ROLE ? props.giver : props.receiver;
      const reach: number = aimed(
        prepareHandshakeArm(
          role.body,
          side,
        )(
          role.bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!
            .worldPosition,
        ).reach,
      );
      return { ready: reach, stroke: reach, relax: reach };
    },
  };
}

/**
 * The record of `IKindProps`'s site.
 */
type IKindProps = {
  giver: AutoMovieHumanSide;
  receiver: AutoMovieHumanSide;
  prop: IAutoMovieMotionHumanProp;
  frame: IAutoMovieRigidTransform;
  handle: string;
  exchange: number;
};
