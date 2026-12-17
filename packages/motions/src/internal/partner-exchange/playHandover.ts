import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { performMutual } from "../layered-action/performMutual";
import { actWithSide } from "../prop-custody/actWithSide";
import { lastWithSide } from "../prop-custody/lastWithSide";
import { HANDOVER_INTERRUPTS } from "./HANDOVER_INTERRUPTS";
import type { IHandover } from "./IHandover";
import { RECEIVE_INTERRUPTS } from "./RECEIVE_INTERRUPTS";
import { RECEIVE_TAKEN_CUTS } from "./RECEIVE_TAKEN_CUTS";
import { RETAINED_OFFER_CUTS } from "./RETAINED_OFFER_CUTS";

type Phase = "approach" | "contact" | "release";

/** Play one role of a prop passed, withdrawn or declined at one shared place. */
export function playHandover(
  context: IAutoMovieMotionHumanActionContext,
  handover: IHandover,
): ReturnType<typeof performMutual> {
  const { role, giver, receiver, giverHand, receiverHand, prop, handle }: IHandover = handover;
  const outcome: IAutoMovieMotionHumanHandover.Outcome = handover.outcome ?? "transfer";
  const gives: boolean = role === "giver";
  const sides: Readonly<
    Record<IHandover["role"], AutoMovieHumanSide | IAutoMovieMotionHumanSideRule>
  > = {
    giver: giverHand ?? { type: "dominant", limb: "hand" },
    receiver: receiverHand ?? { type: "dominant", limb: "hand" },
  };
  const meeting: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind: "handover",
    prop,
    roles: [
      { name: "giver", subject: giver, side: sides.giver },
      { name: "receiver", subject: receiver, side: sides.receiver },
    ],
  });

  return performMutual<Phase | "start" | "end">(context, {
    family: gives ? "handOver" : "receive",
    ...(gives
      ? { decisive: "offered" }
      : outcome === "transfer"
        ? { decisive: "gripClosed" }
        : outcome === "withdraw"
          ? { decisive: "stopped" }
          : {}),
    interrupts: cuts(),
    timing: {
      act: "handover",
      role,
      roles: { giver: timed("giver"), receiver: timed("receiver") },
    },
    partners: [
      gives
        ? { role: "receiver", subject: receiver }
        : { role: "giver", subject: giver },
    ],
    effects: [
      actWithSide(sides[role], (side) =>
        gives
          ? {
              type: "custodyGive",
              props: { prop, side, meeting, outcome, time: "contact", release: "release" },
            }
          : {
              type: "custodyReceive",
              props: {
                prop,
                site: handle,
                side,
                meeting,
                outcome,
                time: "contact",
                release: "release",
                ...(outcome === "transfer"
                  ? {
                      stages: [
                        {
                          type: "goal",
                          goal: {
                            effector: { type: "held", prop, site: handle },
                            target: { type: "place", name: "carry", side },
                          },
                          start: "end",
                        },
                      ],
                    }
                  : {}),
              },
            }),
    ],
  });

  /** A role's own phases, read from that role's body. */
  function timed(name: IHandover["role"]): IAutoMovieMotionHumanAgreedRole<Phase, string> {
    // A receiver who declines never reaches out.
    const travel: IAutoMovieMotionHumanPhases.Length =
      name === "receiver" && outcome === "decline"
        ? 0
        : lastWithSide(sides[name], (side) => ({
            type: "aimed",
            reach: {
              type: "effector",
              limb: `${side}Arm`,
              side,
              target: meeting.frames[name]!,
              effector: { type: "hand", side, surface: "grip" },
            },
            target: meeting.width,
          }));
    return {
      action: name === "giver" ? "handOver" : "receive",
      props: {
        phases: [
          { name: "approach", length: travel, event: false },
          {
            name: "contact",
            length:
              outcome === "withdraw"
                ? 0
                : outcome === "decline"
                  ? meeting.dwell
                  : {
                      type: "longest",
                      of: [meeting.dwell, { type: "default", key: "handover.overlap" }],
                    },
            still: true,
            event: false,
          },
          {
            name: "release",
            length: travel,
            event: name === "giver" && outcome === "transfer",
          },
        ],
        names:
          name === "giver"
            ? { contact: "offered", release: "offerEnd" }
            : outcome === "transfer"
              ? { contact: "gripClosed", end: "taken" }
              : outcome === "withdraw"
                ? { contact: "stopped" }
                : {},
      },
    };
  }

  /** What may follow: the hand that keeps the prop carries it on. */
  function cuts(): IAutoMovieMotionHumanPreparedCuts {
    if (gives)
      return outcome === "transfer" ? HANDOVER_INTERRUPTS : RETAINED_OFFER_CUTS;
    return outcome === "transfer" ? RECEIVE_TAKEN_CUTS : RECEIVE_INTERRUPTS;
  }
}
