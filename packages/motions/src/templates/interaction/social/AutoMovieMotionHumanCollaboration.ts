import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanExchange as Exchange } from "../handling/AutoMovieMotionHumanExchange";

type Operand = contactPlay.Operand;
type Timing = contactPlay.Timing;
type Actor = Omit<contactPlay.Role, "role">;
type Pair = readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay];

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Work and protection done together. */
export namespace AutoMovieMotionHumanCollaboration {
  export interface IEscort extends Timing {
    guide: Actor;
    guest: Actor;
    /** The guest's route; `hold` is the walking seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The guest's elbow and back sites the guide's hands rest on. */
    elbow: string;
    back: string;
    /** The guide's hand on the elbow; the other rests on the back. */
    side: AutoMovieHumanSide;
  }

  /** The guide holds the guest's elbow and keeps a palm on the back. */
  export function escortByElbowAndGuide(props: IEscort): Pair {
    const participants = [{ ...props.guest, role: "guest" }, { ...props.guide, role: "guide" }];
    const entity = props.guest.performer;
    const other = props.side === "left" ? "right" : "left";
    return [
      contactPlay("escortByElbowAndGuide", props, [
        AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
      ], "walk", "release", { role: "guest", participants }),
      contactPlay("escortByElbowAndGuide", props, [{ type: "meetingLink", props: {
        role: "follow", partner: entity, anchor: props.guest.action,
        start: "walk", end: "release",
        holds: [
          { kind: "grip", effector: { type: "hand", side: props.side, surface: "grip" },
            on: { type: "site", entity, site: props.elbow } },
          { kind: "bear", effector: { type: "hand", side: other, surface: "palm" },
            on: { type: "site", entity, site: props.back } },
        ],
      } }], "walk", "release", { role: "guide", participants }),
    ];
  }

  /** One performer of a relay line, the hands it uses and the meeting each link shares. */
  export interface ILink {
    /** The meeting of this giver and the next receiver; its `dwell` sets the cadence. */
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    giverHand: AutoMovieHumanSide;
    receiverHand: AutoMovieHumanSide;
  }

  export interface IBucketBrigade {
    /** At least three people along the line, from the source pile to the target pile. */
    line: readonly [string, string, string, ...string[]];
    /** Each carried item and the free handle its receiver takes. */
    items: readonly { prop: string; handle: string }[];
    /** One link per neighbouring pair, `line.length - 1` in all. */
    links: readonly ILink[];
  }

  /**
   * Pass each item down the line hand to hand. Every relay is one handover, its
   * action ids naming the item and the link, for the chain to play in order.
   */
  export function bucketBrigadePass(props: IBucketBrigade): readonly {
    performer: string;
    action: string;
    play: IAutoMovieMotionHumanPlay;
  }[] {
    return props.items.flatMap(({ prop, handle }) => props.links.flatMap((link, i) => {
      const giver = props.line[i]!;
      const receiver = props.line[i + 1]!;
      const giverAction = `give-${prop}-${i}`;
      const receiverAction = `take-${prop}-${i}`;
      const handover: Exchange.IHandover = {
        giver, receiver, giverAction, receiverAction, prop, handle, outcome: "transfer",
        meeting: link.meeting, giverHand: link.giverHand, receiverHand: link.receiverHand,
      };
      return [
        { performer: giver, action: giverAction, play: Exchange.handOver(handover) },
        { performer: receiver, action: receiverAction, play: Exchange.receive(handover) },
      ];
    }));
  }

  /** The stance numbers of each pull. */
  export const PULLS = {
    tugOfWar: { heading: 180, crouchMetres: 0.18, pitchDegrees: 5 },
    pullBackRescue: { heading: 180, crouchMetres: 0.22, pitchDegrees: 20 },
    haulUpFromLedge: { heading: 180, crouchMetres: 0.35, pitchDegrees: 35 },
  } as const;

  /** Take both grips and lean back against the force the body bears. */
  export function tugOfWarAndPullRescue(props: Timing & {
    mode: keyof typeof PULLS;
    /** Where each hand grips: rope sites or the other's wrists. */
    grips: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;
    /** The pull, newtons, and the share of it this body bears, 0 to 1. */
    newtons: number;
    share: number;
  }): IAutoMovieMotionHumanPlay {
    const pull = PULLS[props.mode];
    const parts: Operand[] = SIDES.map((side) => handGoal({
      side, surface: "grip", align: "frame", touch: true, target: props.grips[side],
      start: "ready", end: "relax",
    }));
    parts.push(
      { type: "trunkCrouch", props: {
        depth: pull.crouchMetres, pitch: pull.pitchDegrees, start: "ready", end: "relax",
      } },
      { type: "trunkLean", props: {
        toward: { type: "heading", azimuth: pull.heading },
        angle: { type: "force", newtons: props.newtons, share: props.share },
        start: "ready", end: "relax",
      } },
    );
    return contactPlay("tugOfWarAndPullRescue", props, parts, "ready", "relax");
  }

  /** How fast a guard goes up, seconds, and how the arms reach out. */
  export const BLOCK_INTENSITIES = {
    calm: { stepSeconds: 1.2, leanDegrees: 0 },
    urgent: { stepSeconds: 0.55, leanDegrees: 8 },
  } as const;

  /**
   * The protector steps to the authored mark between threat and partner and
   * turns to the threat with the arms spread to the frames given.
   */
  export function blockAndShieldPartner(props: {
    protector: Actor;
    protected: Actor;
    /** Seconds to step in; `BLOCK_INTENSITIES` states the calm and urgent ones. */
    stepSeconds: number;
    holdSeconds: number;
    withdrawSeconds: number;
    route: IAutoMovieMotionHumanBase.IRoute;
    threat: IAutoMovieMotionFrameTarget;
    /** The arm frames: one arm sweeps out, or both. */
    arms: Partial<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;
    leanDegrees?: number;
    /** The protected partner's hand site on the protector's back. */
    back: string;
  }): Pair {
    const participants = [
      { ...props.protector, role: "protector" }, { ...props.protected, role: "protected" },
    ];
    const timing = {
      approach: props.stepSeconds, hold: props.holdSeconds, withdraw: props.withdrawSeconds,
    };
    const guard: Operand[] = [
      AutoMovieMotionHumanBase.travel({ ...props.route, start: "start", end: "ready" }),
      { type: "trunkTurn", props: {
        by: { type: "target", target: props.threat }, start: "start", end: "end",
      } },
    ];
    for (const side of SIDES) {
      const target = props.arms[side];
      if (target !== undefined)
        guard.push(handGoal({
          side, surface: "palm", shape: "flat", align: "frame", target,
          start: "ready", end: "relax",
        }));
    }
    if (props.leanDegrees !== undefined)
      guard.push({ type: "trunkLean", props: {
        toward: { type: "target", target: props.threat }, angle: props.leanDegrees,
        start: "ready", end: "relax",
      } });
    return [
      contactPlay("blockAndShieldPartner", timing, guard, "ready", "relax",
        { role: "protector", participants }),
      contactPlay("blockAndShieldPartner", timing, [
        handGoal({
          side: "left", surface: "palm", align: "contact", touch: true,
          target: { type: "site", entity: props.protector.performer, site: props.back },
          start: "ready", end: "relax",
        }),
        { type: "lookAt", props: {
          target: props.threat, recruit: "head", start: "start", end: "end",
        } },
      ], "ready", "relax", { role: "protected", participants }),
    ];
  }
}
