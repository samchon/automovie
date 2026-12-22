import type {
  IAutoMovieMotionHumanHandover,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesPaced,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Action templates for props handed over and hands offered between partners. */
export namespace AutoMovieMotionHumanExchange {
  /** Withdraw the offer on arrival or keep it out while the partner declines. */
  export type RetainedOutcome = Exclude<
    IAutoMovieMotionHumanHandover.Outcome,
    "transfer"
  >;

  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding" | "role">;

  /** Explicit seconds or a steady pace over the compiler-measured travel. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  /** Both calls take one description of the transfer and the same meeting frames. */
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
    approach?: ReachTiming;
    /** Seconds or steady pace for each role's release. Omit to match `approach`. */
    release?: ReachTiming;
    /**
     * Minimum two-hand overlap during a transfer, seconds. Omit for compiler handover timing.
     *
     * @minimum 0
     */
    overlap?: number;
  }

  /** Offer the held object. A withdrawal or decline retains its grip. */
  export function handOver(props: IHandover): IPlay {
    return handover(props, "giver");
  }

  /** Grasp the named free handle, stop short of it or decline the offer. */
  export function receive(props: IHandover): IPlay {
    return handover(props, "receiver");
  }

  function handover(props: IHandover, role: "giver" | "receiver"): IPlay {
    const { prop, handle, outcome, meeting, giverHand, receiverHand } = props;
    const gives = role === "giver";
    const name = gives ? "handOver" : "receive";
    const decisive = gives ? "offered"
      : outcome === "transfer" ? "gripClosed"
        : outcome === "withdraw" ? "stopped" : undefined;
    const cuts: readonly IAutoMovieMotionHumanInterruptRow[] = [{
      window: { start: gives ? "offerEnd" : outcome === "transfer" ? "taken" : 1, end: 1 },
      kind: "inertialize", entry: 0,
      ...(gives !== (outcome === "transfer") ? { keep: ["grip"] } : {}),
    }];
    function timed(part: "giver" | "receiver"): IAutoMovieMotionHumanAgreedRole<string, string> {
      const side = part === "giver" ? giverHand : receiverHand;
      const reach = {
        type: "effector" as const, limb: side === "left" ? "leftArm" as const : "rightArm" as const,
        side, target: meeting.frames[part]!, effector: { type: "hand" as const, side, surface: "grip" as const },
      };
      const travel = (authored: ReachTiming | undefined): IAutoMovieMotionHumanPhases.Length =>
        part === "receiver" && outcome === "decline"
          ? 0
          : authored === undefined
            ? { type: "aimed", target: meeting.width, reach }
            : typeof authored === "number"
              ? authored
              : { type: "transport", reach, pace: authored };
      const approachLength: IAutoMovieMotionHumanPhases.Length = travel(props.approach);
      const releaseLength: IAutoMovieMotionHumanPhases.Length = props.release === undefined
        ? approachLength
        : travel(props.release);
      const overlapLength: IAutoMovieMotionHumanPhases.Length =
        props.overlap ?? { type: "default", key: "handover.overlap" };
      return {
        action: part === "giver" ? "handOver" : "receive",
        props: {
          phases: [
            { name: "approach", length: approachLength, event: false },
            {
              name: "contact", still: true, event: false,
              length: outcome === "withdraw" ? 0 : outcome === "decline" ? meeting.dwell : {
                type: "longest",
                of: [meeting.dwell, overlapLength],
              },
            },
            { name: "release", length: releaseLength, event: part === "giver" && outcome === "transfer" },
          ],
          names: part === "giver" ? { contact: "offered", release: "offerEnd" }
            : outcome === "transfer" ? { contact: "gripClosed", end: "taken" }
              : outcome === "withdraw" ? { contact: "stopped" } : {},
        },
      };
    }
    return {
      name, role,
      law: {
        type: "human",
        timing: { type: "agreed", act: "handover", role, roles: { giver: timed("giver"), receiver: timed("receiver") } },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "custody", over: ["base"] }],
        policy: {
          family: name, interrupts: { stand: cuts, walk: cuts },
          ...(decisive === undefined ? {} : { decisive }),
        },
      },
      binding: {
        partners: [gives
          ? { performer: props.receiver, action: props.receiverAction, role: "receiver" }
          : { performer: props.giver, action: props.giverAction, role: "giver" }],
        groups: {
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

  /** A declined offer or an agreed clasp with explicit pump parameters. */
  export type IHandshakeParams = {
    subject: string;
    partner: string;
    partnerAction?: string;
    hand: AutoMovieHumanSide;
    hold: number;
    /** Seconds or steady pace to extend the hand. An `offer` or `shake` is refused without it. */
    approach?: ReachTiming;
    /** Seconds or steady pace to withdraw the hand. Omit to match `approach`. */
    release?: ReachTiming;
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
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding" | "role"> {
    const { partner, subject, hand } = props;
    const role = props.outcome === "shake" ? props.role
      : props.outcome === "offer" ? "initiator" : "responder";
    const other = role === "initiator" ? "responder" : "initiator";
    const meeting: IAutoMovieMotionHumanMeeting.IShare = {
      kind: "handshake",
      placement: { height: "waist", facing: "medial" },
      roles: [
        { name: "initiator", subject: role === "initiator" ? subject : partner, side: hand },
        { name: "responder", subject: role === "responder" ? subject : partner, side: hand },
      ],
      ...(props.outcome !== "shake" && props.at !== undefined ? { at: props.at } : {}),
    };
    function target(name: string): IAutoMovieMotionFrameTargetMeeting {
      return props.outcome === "shake"
        ? props.meeting.frames[name]!
        : { type: "meeting", meeting, role: name };
    }
    const pump: IAutoMovieMotionHumanPartOf | undefined = props.outcome === "shake" ? {
      type: "of",
      props: {
        stroke: { type: "meeting", meeting: props.meeting, amplitude: props.amplitude },
        effector: { type: "hand", side: hand, surface: "palm" },
        count: props.count, cycleSeconds: props.cycleSeconds,
        start: "ready", end: "shakeEnd",
      },
    } : undefined;
    function timed(name: string): IAutoMovieMotionHumanAgreedRole<string, string> {
      const reach = {
        type: "effector" as const, limb: hand === "left" ? "leftArm" as const : "rightArm" as const,
        side: hand, target: target(name),
        effector: { type: "hand" as const, side: hand, surface: "palm" as const },
      };
      const travel = (authored: ReachTiming | undefined): IAutoMovieMotionHumanPhases.Length =>
        name === "responder" && !pump
          ? 0
          : authored === undefined
            ? { type: "transport", reach }
            : typeof authored === "number"
              ? authored
              : { type: "transport", reach, pace: authored };
      const approachLength: IAutoMovieMotionHumanPhases.Length = travel(props.approach);
      const releaseLength: IAutoMovieMotionHumanPhases.Length = props.release === undefined
        ? approachLength
        : travel(props.release);
      const cycles: IAutoMovieMotionHumanPhases.Length = pump
        ? { type: "operation", operation: pump } : 0;
      return {
        action: "handshake",
        props: {
          phases: [
            { name: "approach", length: approachLength, event: false },
            { name: "ready", length: cycles, fixed: true },
            {
              name: "shakeEnd", still: true, event: pump !== undefined,
              length: pump ? {
                type: "split", of: { type: "longest", of: [props.hold, cycles] },
                lead: cycles, take: "rest",
              } : props.hold,
            },
            { name: "relax", length: releaseLength },
          ],
          ...(pump ? { names: { ready: "clasp", relax: "release" } } : {}),
        },
      };
    }
    const reach: IAutoMovieMotionHumanOperand[] = props.outcome === "refuse" ? [] : [
      AutoMovieMotionHumanReach.arm({
        side: hand, back: "end",
        ...(pump ? {} : { shape: "flat" }),
        stages: [{
          type: "goal", start: "ready", end: "relax",
          goal: {
            effector: { type: "hand", side: hand, surface: "palm" },
            target: target(role), align: "frame",
          },
          ...(pump ? { touch: true } : {}),
        }],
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
        base: { type: "entered", props: {} },
        parts: [
          { type: "inputs", name: "reach", over: ["base"], as: "offered" },
          { type: "inputs", name: "clasp", over: ["base", "offered"] },
        ],
        policy: {
          family: "handshake", decisive: "ready",
          interrupts: {
            stand: [
              { window: { start: 0, end: "ready" }, entry: 0, kind: "inertialize" },
              { window: { start: "relax", end: 1 }, entry: 0, kind: "inertialize" },
            ],
            walk: [{ window: { start: "relax", end: 1 }, entry: 0, kind: "inertialize" }],
          },
        },
      },
      binding: {
        partners: [{ performer: partner, action: props.partnerAction ?? "handshake", role: other }],
        groups: {
          reach,
          clasp: pump ? [pump, {
            type: "handClose",
            props: {
              side: hand,
              target: { type: "site", entity: partner, site: hand === "left" ? "palmLeft" : "palmRight" },
              start: "ready", end: "relax", open: { start: "approach" },
            },
          }] : [],
        },
      },
    };
  }
}
