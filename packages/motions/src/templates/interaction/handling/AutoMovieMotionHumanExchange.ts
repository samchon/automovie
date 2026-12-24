import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
} from "@automovie/interface";

import { reachLength } from "../../../internal/play/reachLength";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";

/** Action templates for props handed over and hands offered between partners. */
export namespace AutoMovieMotionHumanExchange {
  /** Withdraw the offer on arrival or keep it out while the partner declines. */
  export type RetainedOutcome = Exclude<
    IAutoMovieMotionHumanHandover.Outcome,
    "transfer"
  >;

  /**
   * Both calls take one description of the transfer and the same meeting frames.
   * Both hands hold the prop for the meeting's `dwell` before the giver lets go.
   */
  export interface IHandover {
    giver: string;
    receiver: string;
    giverAction: string;
    receiverAction: string;
    giverHand: AutoMovieHumanSide;
    receiverHand: AutoMovieHumanSide;
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    prop: string;
    handle: string;
    outcome: IAutoMovieMotionHumanHandover.Outcome;
    /** Seconds or steady pace for each role's approach. Omit for compiler aimed timing. */
    approach?: IAutoMovieMotionHumanReachTiming;
    /** Seconds or steady pace for each role's release. Omit to match `approach`. */
    release?: IAutoMovieMotionHumanReachTiming;
    /**
     * What each role's trunk and legs do under the exchanging hand, on the
     * instants `start`, `contact`, `release` and `end`. The entered posture when absent.
     */
    body?: Partial<Record<"giver" | "receiver", readonly IAutoMovieMotionHumanOperand<string>[]>>;
  }

  /** Offer the held object. A withdrawal or decline retains its grip. */
  export function handOver(props: IHandover): IAutoMovieMotionHumanPlay {
    return handover(props, "giver");
  }

  /** Grasp the named free handle, stop short of it or decline the offer. */
  export function receive(props: IHandover): IAutoMovieMotionHumanPlay {
    return handover(props, "receiver");
  }

  /** A declined offer or an agreed clasp with explicit pump parameters. */
  export type IHandshakeParams = {
    subject: string;
    partner: string;
    partnerAction?: string;
    hand: AutoMovieHumanSide;
    hold: number;
    /** Seconds or steady pace to extend the hand of an `offer` or `shake`. Omit for the performer's `style.transport`. */
    approach?: IAutoMovieMotionHumanReachTiming;
    /** Seconds or steady pace to withdraw the hand. Omit to match `approach`. */
    release?: IAutoMovieMotionHumanReachTiming;
  } & (
    | {
        outcome: "offer" | "refuse";
        /** Optional shared contact frame for the offered handshake meeting. */
        at?: IAutoMovieMotionHumanMeeting.IShareOrdinary["at"];
      }
    | {
        outcome: "shake";
        role: "initiator" | "responder";
        meeting: IAutoMovieMotionHumanMeeting.IShared;
        count: number;
        cycleSeconds: number;
        amplitude: number;
      }
  );

  /** Both roles agree on the clock. A refusal keeps the entered posture. */
  export function handshake(
    props: IHandshakeParams,
  ): IAutoMovieMotionHumanPlay {
    const { partner, subject, hand } = props;
    const role = props.outcome === "shake"
      ? props.role
      : props.outcome === "offer"
        ? "initiator"
        : "responder";
    const other = role === "initiator" ? "responder" : "initiator";
    const meeting: IAutoMovieMotionHumanMeeting.IShare = {
      kind: "handshake",
      placement: { height: "waist", facing: "medial" },
      roles: [
        {
          name: "initiator",
          subject: role === "initiator" ? subject : partner,
          side: hand,
        },
        {
          name: "responder",
          subject: role === "responder" ? subject : partner,
          side: hand,
        },
      ],
      ...(props.outcome !== "shake" && props.at !== undefined ? { at: props.at } : {}),
    };
    function target(name: string): IAutoMovieMotionFrameTargetMeeting {
      return props.outcome === "shake"
        ? props.meeting.frames[name]!
        : { type: "meeting", meeting, role: name };
    }
    const pump: IAutoMovieMotionHumanPartOf | undefined = props.outcome === "shake"
      ? AutoMovieMotionHumanRepeat.of({
          stroke: {
            type: "meeting",
            meeting: props.meeting,
            amplitude: props.amplitude,
          },
          effector: { type: "hand", side: hand, surface: "palm" },
          count: props.count,
          cycleSeconds: props.cycleSeconds,
          start: "ready",
          end: "shakeEnd",
        })
      : undefined;
    function timed(
      name: string,
    ): IAutoMovieMotionHumanAgreedRole<string, string> {
      const reach = {
        type: "effector" as const,
        limb: hand === "left" ? "leftArm" as const : "rightArm" as const,
        side: hand,
        target: target(name),
        effector: {
          type: "hand" as const,
          side: hand,
          surface: "palm" as const,
        },
      };
      const travel = (
        authored: IAutoMovieMotionHumanReachTiming | undefined,
      ): IAutoMovieMotionHumanPhases.Length =>
        name === "responder" && !pump
          ? 0
          : reachLength(authored, { type: "transport", reach });
      const approachLength: IAutoMovieMotionHumanPhases.Length = travel(
        props.approach,
      );
      const releaseLength: IAutoMovieMotionHumanPhases.Length = props.release === undefined
        ? approachLength
        : travel(props.release);
      const cycles: IAutoMovieMotionHumanPhases.Length = pump
        ? { type: "operation", operation: pump }
        : 0;
      return {
        action: "handshake",
        props: {
          phases: [
            { name: "approach", length: approachLength, event: false },
            { name: "ready", length: cycles, fixed: true },
            {
              name: "shakeEnd",
              still: true,
              event: pump !== undefined,
              length: pump
                ? {
                    type: "split",
                    of: { type: "longest", of: [props.hold, cycles] },
                    lead: cycles,
                    take: "rest",
                  }
                : props.hold,
            },
            { name: "relax", length: releaseLength },
          ],
          ...(pump ? { names: { ready: "clasp", relax: "release" } } : {}),
        },
      };
    }
    const reach: IAutoMovieMotionHumanOperand[] = props.outcome === "refuse"
      ? []
      : [
          AutoMovieMotionHumanReach.arm({
            side: hand,
            back: "end",
            ...(pump ? {} : { shape: "flat" }),
            stages: [
              {
                type: "goal",
                start: "ready",
                end: "relax",
                goal: {
                  effector: { type: "hand", side: hand, surface: "palm" },
                  target: target(role),
                  align: "frame",
                },
                ...(pump ? { touch: true } : {}),
              },
            ],
          }),
        ];
    return {
      name: "handshake", role,
      law: {
        type: "human",
        timing: {
          type: "agreed", act: "handshake", role,
          roles: { initiator: timed("initiator"), responder: timed("responder") },
        },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "inputs", name: "reach", over: ["base"], as: "offered" },
          { type: "inputs", name: "clasp", over: ["base", "offered"] },
        ],
        policy: {
          family: "handshake", decisive: "ready",
          interrupts: {
            // Anything may take over but while the hands are joined.
            any: [
              { window: { start: 0, end: "ready" }, entry: 0, kind: "inertialize" },
              { window: { start: "relax", end: 1 }, entry: 0, kind: "inertialize" },
            ],
          },
        },
      },
      binding: {
        partners: [{ performer: partner, action: props.partnerAction ?? "handshake", role: other }],
        groups: {
          reach,
          clasp: pump ? [pump, AutoMovieMotionHumanHand.close({
            side: hand,
            target: { type: "site", entity: partner, site: hand === "left" ? "palmLeft" : "palmRight" },
            start: "ready", end: "relax", open: { start: "approach" },
          })] : [],
        },
      },
    };
  }

  function handover(
    props: IHandover,
    role: "giver" | "receiver",
  ): IAutoMovieMotionHumanPlay {
    const { prop, handle, outcome, meeting, giverHand, receiverHand } = props;
    const gives = role === "giver";
    const body = props.body?.[role];
    const name = gives ? "handOver" : "receive";
    const decisive = gives
      ? "offered"
      : outcome === "transfer"
        ? "gripClosed"
        : outcome === "withdraw"
          ? "stopped"
          : undefined;
    const cuts: readonly IAutoMovieMotionHumanInterruptRow[] = [
      {
        window: {
          start: gives ? "offerEnd" : outcome === "transfer" ? "taken" : 1,
          end: 1,
        },
        kind: "inertialize",
        entry: 0,
        ...(gives !== (outcome === "transfer") ? { keep: ["grip"] } : {}),
      },
    ];
    function timed(
      part: "giver" | "receiver",
    ): IAutoMovieMotionHumanAgreedRole<string, string> {
      const side = part === "giver" ? giverHand : receiverHand;
      const reach = {
        type: "effector" as const,
        limb: side === "left" ? "leftArm" as const : "rightArm" as const,
        side,
        target: meeting.frames[part]!,
        effector: { type: "hand" as const, side, surface: "grip" as const },
      };
      const travel = (
        authored: IAutoMovieMotionHumanReachTiming | undefined,
      ): IAutoMovieMotionHumanPhases.Length =>
        part === "receiver" && outcome === "decline"
          ? 0
          : reachLength(authored, {
              type: "aimed",
              target: meeting.width,
              reach,
            });
      const approachLength: IAutoMovieMotionHumanPhases.Length = travel(
        props.approach,
      );
      const releaseLength: IAutoMovieMotionHumanPhases.Length = props.release === undefined
        ? approachLength
        : travel(props.release);
      return {
        action: part === "giver" ? "handOver" : "receive",
        props: {
          phases: [
            { name: "approach", length: approachLength, event: false },
            {
              name: "contact",
              still: true,
              event: false,
              length: outcome === "withdraw" ? 0 : meeting.dwell,
            },
            {
              name: "release",
              length: releaseLength,
              event: part === "giver" && outcome === "transfer",
            },
          ],
          names: part === "giver"
            ? { contact: "offered", release: "offerEnd" }
            : outcome === "transfer"
              ? { contact: "gripClosed", end: "taken" }
              : outcome === "withdraw"
                ? { contact: "stopped" }
                : {},
        },
      };
    }
    return {
      name, role,
      law: {
        type: "human",
        timing: { type: "agreed", act: "handover", role, roles: { giver: timed("giver"), receiver: timed("receiver") } },
        base: AutoMovieMotionHumanBase.entered(),
        parts: body === undefined ? [{ type: "inputs", name: "custody", over: ["base"] }] : [
          { type: "inputs", name: "body", over: ["base"], chained: true },
          { type: "inputs", name: "custody", over: ["base", "body"] },
        ],
        policy: {
          family: name, interrupts: { any: cuts },
          ...(decisive === undefined ? {} : { decisive }),
        },
      },
      binding: {
        partners: [gives
          ? { performer: props.receiver, action: props.receiverAction, role: "receiver" }
          : { performer: props.giver, action: props.giverAction, role: "giver" }],
        groups: {
          ...(body === undefined ? {} : { body }),
          custody: [gives
            ? AutoMovieMotionHumanCustody.give({
                prop, side: giverHand, meeting, outcome, time: "contact", release: "release",
              })
            : AutoMovieMotionHumanCustody.receive({
                prop, site: handle, side: receiverHand, meeting, outcome, time: "contact", release: "release",
                ...(outcome === "transfer" ? {
                  stages: [{
                    type: "goal",
                    goal: {
                      effector: { type: "held", prop, site: handle },
                      target: { type: "place", name: "carry", side: receiverHand },
                    },
                    start: "end",
                  }],
                } : {}),
              })],
        },
      },
    };
  }
}
