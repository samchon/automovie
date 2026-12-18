import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { performMutual } from "../layered-action/performMutual";
import { actWithSide } from "../prop-custody/actWithSide";
import { lastWithSide } from "../prop-custody/lastWithSide";
import { HANDSHAKE_CYCLE_SECONDS } from "./HANDSHAKE_CYCLE_SECONDS";
import { HANDSHAKE_INTERRUPTS } from "./HANDSHAKE_INTERRUPTS";

type Role = "initiator" | "responder";
type Phase = "approach" | "ready" | "shakeEnd" | "relax";
type Instant = Phase | "start" | "end";

/** Play one partner of a handshake, or of an offered hand the other declines. */
export function playHandshake(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandshake.IParams>,
): ReturnType<typeof performMutual> {
  const { partner, hand, count = 2, outcome = "shake" }: IAutoMovieMotionHumanHandshake.IParams =
    context.params;
  const shakes: boolean = outcome === "shake";
  // Both partners name the same cast: the offerer, or else the earlier subject, initiates.
  const leads: boolean = shakes ? context.subject < partner : outcome === "offer";
  const role: Role = leads ? "initiator" : "responder";
  const other: Role = leads ? "responder" : "initiator";
  const initiator: string = leads ? context.subject : partner;
  const responder: string = leads ? partner : context.subject;
  const side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    hand ?? { type: "dominant", limb: "hand", of: initiator };
  const meeting: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind: "handshake",
    roles: [
      { name: "initiator", subject: initiator, side },
      { name: "responder", subject: responder, side },
    ],
  });
  let pump: IAutoMovieMotionHumanOperand<Instant> | undefined;

  return performMutual<Instant>(context, {
    family: "handshake",
    decisive: "ready",
    interrupts: HANDSHAKE_INTERRUPTS,
    timing: {
      act: "handshake",
      role,
      roles: { initiator: timed("initiator"), responder: timed("responder") },
    },
    partners: [{ role: other, subject: partner }],
    // The partner who refuses keeps the pose it entered with.
    limbs:
      outcome === "refuse"
        ? []
        : [
            actWithSide<Instant>(side, (acting) => ({
              type: "reachArm",
              props: {
                side: acting,
                stages: [
                  {
                    type: "goal",
                    goal: {
                      effector: { type: "hand", side: acting, surface: "palm" },
                      target: meeting.frames[role]!,
                      align: "frame",
                    },
                    start: "ready",
                    end: "relax",
                    ...(shakes ? { touch: true as const } : {}),
                  },
                ],
                back: "end",
                ...(shakes ? {} : { shape: "flat" as const }),
              },
            })),
          ],
    effects: shakes
      ? [
          pumps(),
          actWithSide<Instant>(side, (acting) => ({
            type: "handClose",
            props: {
              side: acting,
              target: {
                type: "site",
                entity: partner,
                site: acting === "left" ? "palmLeft" : "palmRight",
              },
              start: "ready",
              end: "relax",
              open: { start: "approach" },
            },
          })),
        ]
      : [],
  });

  /** A partner's own phases, read from that partner's body. */
  function timed(name: Role): IAutoMovieMotionHumanAgreedRole<Phase, string> {
    const travel: IAutoMovieMotionHumanPhases.Length =
      name === "responder" && !shakes
        ? 0
        : lastWithSide(side, (acting) => ({
            type: "aimed",
            reach: {
              type: "effector",
              limb: `${acting}Arm`,
              side: acting,
              target: meeting.frames[name]!,
              effector: { type: "hand", side: acting, surface: "palm" },
            },
            target: meeting.width,
          }));
    const shaken: IAutoMovieMotionHumanPhases.Length = {
      type: "operation",
      operation: pumps(),
    };
    return {
      action: "handshake",
      props: {
        phases: [
          { name: "approach", length: travel, event: false },
          { name: "ready", length: shakes ? shaken : 0, fixed: true },
          {
            name: "shakeEnd",
            // The joined hands rest for what the pumps leave of the dwell.
            length: shakes
              ? {
                  type: "split",
                  of: { type: "longest", of: [meeting.dwell, shaken] },
                  lead: shaken,
                  take: "rest",
                }
              : meeting.dwell,
            still: true,
            event: shakes,
          },
          { name: "relax", length: travel },
        ],
        names: shakes ? { ready: "clasp", relax: "release" } : {},
      },
    };
  }

  /** The joined hands go up and down about the clasp. */
  function pumps(): IAutoMovieMotionHumanOperand<Instant> {
    return (pump ??= actWithSide<Instant>(side, (acting) => ({
      type: "of",
      props: {
        stroke: { type: "meeting", meeting, amplitude: meeting.amplitude! },
        effector: { type: "hand", side: acting, surface: "palm" },
        count,
        cycleSeconds: HANDSHAKE_CYCLE_SECONDS,
        start: "ready",
        end: "shakeEnd",
      },
    })));
  }
}
