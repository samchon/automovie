import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";

type Cast = contactPlay.Cast;
type Operand = contactPlay.Operand;
type Timing = contactPlay.Timing;
const { sequence: contactSequence } = contactPlay;

/** A staged cue bears no weight. A clinch requires actual partner holds. */
export namespace AutoMovieMotionHumanGrappling {
  export type Blocking =
    | { type: "denied" }
    | { type: "turn"; degrees: number }
    | { type: "dip"; depth: number; pitch: number };

  export interface ICue extends Timing, Cast {
    blocking: Blocking;
    contact?: { side: AutoMovieHumanSide; target: IAutoMovieMotionFrameTarget };
  }

  /** Both performers keep their own footing even when the attempted beat is denied. */
  export function grapple(props: ICue): IAutoMovieMotionHumanPlay {
    const { blocking, contact, approach: rise, withdraw: fall } = props;
    const parts: Operand[] = [];
    if (blocking.type === "turn")
      parts.push(AutoMovieMotionHumanTrunk.turn({
        by: { type: "yaw", degrees: blocking.degrees }, start: "start", end: "end", rise, fall,
      }));
    if (blocking.type === "dip")
      parts.push(AutoMovieMotionHumanTrunk.crouch({
        depth: blocking.depth, pitch: blocking.pitch, start: "start", end: "end", rise, fall,
      }));
    if (contact && blocking.type !== "denied")
      parts.push(AutoMovieMotionHumanReach.arm({
        side: contact.side, back: "end",
        stages: [{
          type: "goal", touch: true, start: "accent", end: "release",
          goal: {
            effector: { type: "hand", side: contact.side, surface: "palm" },
            target: contact.target, align: "contact",
          },
        }],
      }));
    return contactSequence("grapple", {
      phases: [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "accent", length: props.hold, fixed: true },
        { name: "release", length: props.withdraw, fixed: true },
      ],
      names: { end: "settled" },
    }, parts, "accent", props);
  }

  export interface IClinch extends Timing {
    partner: string;
    holds: readonly [IAutoMovieMotionHumanMeeting.ILinkHold, IAutoMovieMotionHumanMeeting.ILinkHold];
    under?: { depth: number; pitch: number };
  }

  /** Both contacts follow the partner throughout the same hold. */
  export function clinch(props: IClinch): IAutoMovieMotionHumanPlay {
    const parts: Operand[] = [];
    if (props.under)
      parts.push(AutoMovieMotionHumanTrunk.crouch({
        ...props.under, start: "start", end: "end", rise: props.approach, fall: props.withdraw,
      }));
    parts.push(AutoMovieMotionHumanMeeting.link({
      partner: props.partner, holds: props.holds, role: "lead", start: "ready", end: "relax",
    }));
    return contactPlay("clinch", props, parts, "ready", "relax");
  }

  /** The forearm and opposite palm bear on separate authored sites. */
  export function headlock(props: Timing & {
    partner: string; side: AutoMovieHumanSide; neck: string; backOfHead: string;
  }): IAutoMovieMotionHumanPlay {
    const { partner: entity, side } = props;
    return { ...clinch({ ...props, holds: [
      { kind: "bear", effector: { type: "forearm", side }, on: { type: "site", entity, site: props.neck } },
      {
        kind: "bear", effector: { type: "hand", side: side === "left" ? "right" : "left", surface: "palm" },
        on: { type: "site", entity, site: props.backOfHead },
      },
    ] }), name: "headlock" };
  }

  /** Sustain the chosen pair of holds for the authored duration. */
  export function restrain(props: IClinch): IAutoMovieMotionHumanPlay {
    return { ...clinch(props), name: "restrain" };
  }

  export interface IGrab extends Timing {
    side: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTargetSite;
  }

  /** Close on a body or garment site, release it and withdraw. */
  export function grab(props: IGrab): IAutoMovieMotionHumanPlay {
    return grip("grab", props, []);
  }

  /** Follow the staged pull after closing on the chosen hair site. */
  export function hairPull(props: IGrab & {
    pull: IAutoMovieMotionHumanReach.IStage<string>;
  }): IAutoMovieMotionHumanPlay {
    return contactSequence("hairPull", {
      phases: [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "ready", length: props.hold, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ],
      names: { relax: "strokeEnd" },
    }, [AutoMovieMotionHumanReach.arm({
      side: props.side, back: "end",
      stages: [
        {
          type: "goal", touch: true, start: "ready",
          goal: {
            effector: { type: "hand", side: props.side, surface: "indexTip" },
            target: props.target,
          },
        },
        props.pull,
      ],
    })], "ready");
  }

  function grip(name: string, props: IGrab, stages: readonly IAutoMovieMotionHumanReach.IStage<string>[]): IAutoMovieMotionHumanPlay {
    return contactSequence(name, {
      phases: [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "ready", length: props.hold, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ],
      names: { relax: "strokeEnd" },
    }, [AutoMovieMotionHumanGrip.on({
      side: props.side, target: props.target, start: "start", time: "ready",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      release: "relax", back: "end", stages,
    })], "ready");
  }
}
