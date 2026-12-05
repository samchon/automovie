import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolveMutualGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IHandshakeOfferMeeting } from "./IHandshakeOfferMeeting";
import type { IHandshakeOfferSide } from "./IHandshakeOfferSide";
import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { meetHumanSeatedReachGoal } from "../seated-reach/meetHumanSeatedReachGoal";
import { HANDSHAKE_MEETING_ROLE } from "./HANDSHAKE_MEETING_ROLE";
import { prepareHandshakeOfferPoint } from "./prepareHandshakeOfferPoint";

/**
 * The meeting kind of a handshake.
 * Parameter props: The shaking hand, the pump's amplitude, the shake's seconds
 * and the acting arm of a partner for the mutual goal.
 * Returns: The kind: contacts `meet` (the palms' point) and `along` (that
 * point plus the first ordered partner's finger direction, a unit vector).
 */
export function createHandshakeMeetingKind(props: IKindProps): IAutoMovieMotionMeetingKind {
  const upperArm: number = AutoMovieEngineBoneIndex[`${props.side}UpperArm`];
  function shoulder(role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
    return role.bones[upperArm]!.worldPosition;
  }
  const aimed: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  return {
    name: `handshake-${props.side}`,
    roles: [HANDSHAKE_MEETING_ROLE, HANDSHAKE_MEETING_ROLE],
    contacts: {
      meet: HUMAN_TARGET_DEFAULTS.ahead,
      along: HUMAN_TARGET_DEFAULTS.ahead,
    },
    place: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): Record<string, IAutoMovieVector3> => {
      const point: ReturnType<typeof prepareHandshakeOfferPoint> =
        prepareHandshakeOfferPoint(
          roles[0]!.body,
          roles[1]!.body,
          props.side,
          props.pump,
        );
      const met: IHandshakeOfferMeeting = meetHumanSeatedReachGoal<
        IHandshakeOfferSide,
        IHandshakeOfferMeeting
      >(
        [roles[0]!, roles[1]!],
        [
          { shoulder: shoulder(roles[0]!) },
          { shoulder: shoulder(roles[1]!) },
        ],
        point,
      );
      return {
        meet: met.point,
        along: AutoMovieEngineVector3.add(met.point, met.fingers),
      };
    },
    timing: (
      role: IAutoMovieMotionMeetingRole,
    ): IAutoMovieMotionMeetingTiming => {
      const reach: number = aimed(
        props.arm(role.body)(shoulder(role)).reach,
      );
      return { ready: reach, stroke: reach, relax: reach + props.shake };
    },
  };
}

/**
 * The record of `IKindProps`'s site.
 */
type IKindProps = {
  side: AutoMovieHumanSide;
  pump: number;
  shake: number;
  arm: (
    body: IAutoMovieMotionHumanBody,
  ) => (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide;
};
