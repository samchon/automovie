import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { bySide } from "../layered-action/bySide";
import type { IMutualAction } from "../layered-action/IMutualAction";
import { performMutual } from "../layered-action/performMutual";
import { lastWithSide } from "../prop-custody/lastWithSide";
import { HIGH_FIVE_INTERRUPTS } from "./HIGH_FIVE_INTERRUPTS";
import { HIGH_FIVE_KINDS } from "./HIGH_FIVE_KINDS";

type Role = "initiator" | "responder";
type Phase = "wait" | "approach" | "meet" | "rebound";
type Instant = Phase | "start" | "end";

/**
 * Half a hand: the straight stretch before and after the contact, after MoveIt's
 * pre-grasp approach and post-grasp retreat (the length is provisional).
 */
const STRETCH: IAutoMovieMotionFrameTargetProportional.IDistance = {
  shares: { hand: 0.5 },
};

/**
 * Bring a hand, or the prop it holds, to a contact shared with a partner, then
 * part.
 *
 * Parameter action: The name both partners perform it under.
 */
export function playHighFive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighFive.IParams>,
  action: AutoMovieMotionHumanActionKey = "highFive",
): ReturnType<typeof performMutual> {
  const p: IAutoMovieMotionHumanHighFive.IParams = context.params;
  const { prop, window }: typeof p = p;
  const kind: IAutoMovieMotionHumanHighFive.Kind = p.kind ?? "high";
  // Both partners name the same cast: the earlier subject initiates.
  const leads: boolean = context.subject < p.partner;
  const role: Role = leads ? "initiator" : "responder";
  const other: Role = leads ? "responder" : "initiator";
  const initiator: string = leads ? context.subject : p.partner;
  const side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    p.hand ?? { type: "dominant", limb: "hand", of: initiator };
  const shared: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind: prop === undefined ? HIGH_FIVE_KINDS[kind] : "toast",
    roles: [
      { name: "initiator", subject: initiator, side },
      { name: "responder", subject: leads ? p.partner : context.subject, side },
    ],
    ...(p.at === undefined
      ? {}
      : {
          at: {
            type: "world",
            transform: {
              position: p.at,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
  });
  const target: IAutoMovieMotionFrameTarget = shared.frames[role]!;
  // A low five's initiator holds its palm up; only the responder strikes it.
  const strikes: boolean =
    prop !== undefined || kind !== "low" || role === "responder";

  const timing: IMutualAction<Instant>["timing"] = {
    act: "highFive",
    role,
    roles: { initiator: timed("initiator"), responder: timed("responder") },
  };
  return performMutual<Instant>(
    context,
    bySide<IMutualAction<Instant>>(side, (acting: AutoMovieHumanSide) => ({
      family: "highFive",
      decisive: "meet",
      interrupts: HIGH_FIVE_INTERRUPTS,
      timing,
      partners: [{ role: other, subject: p.partner }],
      limbs: [
        prop === undefined && kind === "high"
          ? AutoMovieMotionHumanReach.openPalmReturn<Instant>({
              side: acting,
              target,
              setback: STRETCH,
              time: "meet",
              holdEnd: "rebound",
            })
          : AutoMovieMotionHumanReach.arm<Instant>({
              side: acting,
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: effector(acting),
                    target,
                    align: "frame",
                    approach:
                      prop === undefined
                        ? { x: 0, y: 1, z: 0 }
                        : { x: 0, y: 0, z: 1 },
                    ...(strikes ? { setback: STRETCH, retreat: STRETCH } : {}),
                  },
                  start: "meet",
                  end: "rebound",
                  touch: true,
                },
              ],
              back: "end",
            }),
      ],
      effects: [
        prop === undefined
          ? AutoMovieMotionHumanHand.shape<Instant>({
              side: acting,
              shape: kind === "fist" ? "fist" : "flat",
              start: "meet",
              end: "rebound",
            })
          : AutoMovieMotionHumanCustody.prepareCarry<Instant>({
              prop,
              sides: [acting],
              start: "start",
              end: "end",
            }),
      ],
    })),
  );

  /** A role's own phases, read from that role's body. */
  function timed(name: Role): IAutoMovieMotionHumanAgreedRole<Phase, string> {
    const approach: IAutoMovieMotionHumanPhases.Length = length("aimed", name);
    return {
      action,
      props: {
        phases: [
          {
            name: "wait",
            length:
              window?.start === undefined
                ? 0
                : { type: "film", time: window.start, before: approach },
            still: true,
            event: false,
          },
          { name: "approach", length: approach, event: false },
          {
            name: "meet",
            length:
              window?.end === undefined
                ? AutoMovieMotionHumanMeeting.dwell(shared)
                : { type: "film", time: window.end },
            still: true,
            fixed: true,
          },
          { name: "rebound", length: length("transport", name) },
        ],
      },
    };
  }

  /** What meets the partner: the acting hand, or the prop it holds. */
  function effector(acting: AutoMovieHumanSide): IAutoMovieMotionHumanEffector {
    return prop === undefined
      ? { type: "hand", side: acting, surface: kind === "fist" ? "fist" : "palm" }
      : { type: "held", prop, site: p.point ?? "lip" };
  }

  /** The time of a role's movement between its entry and the contact. */
  function length(
    type: "aimed" | "transport",
    name: Role,
  ): IAutoMovieMotionHumanPhases.Length {
    return lastWithSide(side, (acting) => {
      const reach: ReturnType<typeof AutoMovieMotionHumanReach.travel> =
        AutoMovieMotionHumanReach.travel({
          limb: `${acting}Arm`,
          side: acting,
          target: shared.frames[name]!,
          // Each glass has its own name, so both roles time the hand that holds it.
          effector:
            prop === undefined
              ? effector(acting)
              : { type: "hand", side: acting, surface: "grip" },
        });
      return type === "aimed"
        ? { type, reach, target: shared.width }
        : { type, reach };
    });
  }
}
