import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting as Meeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { contactPlay } from "../play/contactPlay";

/** The leader walks the route and the follower keeps its steps, both bound to the other. */
export function linkedWalk(
  { name, props, lead, follow, held, holds, leading, following }: linkedWalk.IProps,
): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
  const participants = [lead, follow];
  const window = { start: "walk", end: "release" };
  return [
    contactPlay(
      name,
      props,
      [
        AutoMovieMotionHumanBase.travel({ ...props.route, ...window }),
        Meeting.link({
          role: "lead",
          partner: follow.performer,
          ...window,
          holds: held,
        }),
        ...(leading ?? []),
      ],
      "walk",
      "release",
      { role: lead.role, participants },
    ),
    contactPlay(
      name,
      props,
      [
        Meeting.link({
          role: "follow",
          partner: lead.performer,
          anchor: lead.action,
          ...window,
          holds,
        }),
        ...(following ?? []),
      ],
      "walk",
      "release",
      { role: follow.role, participants },
    ),
  ];
}

/** Companion types of {@link linkedWalk}. */
export namespace linkedWalk {
  export interface IProps {
    name: string;
    props: contactPlay.Timing & { route: IAutoMovieMotionHumanBase.IRoute };
    lead: contactPlay.Role;
    follow: contactPlay.Role;
    /** What the leader's own arm holds of the follower, and the reverse. */
    held: readonly IAutoMovieMotionHumanMeeting.ILinkHold<string>[];
    holds: readonly IAutoMovieMotionHumanMeeting.ILinkHold<string>[];
    leading?: readonly contactPlay.Operand[];
    following?: readonly contactPlay.Operand[];
  }
}
