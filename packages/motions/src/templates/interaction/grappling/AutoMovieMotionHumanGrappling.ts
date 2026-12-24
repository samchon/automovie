import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

type Cast = contactPlay.Cast;
type Operand = contactPlay.Operand;
type Timing = contactPlay.Timing;
const { sequence: contactSequence } = contactPlay;

/** A staged cue bears no weight. A clinch requires actual partner holds. */
export namespace AutoMovieMotionHumanGrappling {
  /** One move of the trunk: a turn, or a dip of the hips with a pitch forward. */
  export type Move =
    | { type: "turn"; degrees: number }
    | { type: "dip"; depth: number; pitch: number };

  export type Blocking =
    | { type: "denied" }
    | Move
    /** Several moves on one accent, such as a throw that turns in under the partner. */
    | { type: "together"; moves: readonly [Move, Move, ...Move[]] };

  export interface ICue extends Timing, Cast {
    blocking: Blocking;
    contact?: { side: AutoMovieHumanSide; target: IAutoMovieMotionFrameTarget };
  }

  /** Both performers keep their own footing even when the attempted beat is denied. */
  export function grapple(props: ICue): IAutoMovieMotionHumanPlay {
    const { blocking, contact, approach: rise, withdraw: fall } = props;
    const parts: Operand[] = [];
    const moves: readonly Move[] = blocking.type === "denied"
      ? []
      : blocking.type === "together"
        ? blocking.moves
        : [blocking];
    for (const move of moves)
      parts.push(move.type === "turn"
        ? AutoMovieMotionHumanTrunk.turn({
            by: { type: "yaw", degrees: move.degrees }, start: "start", end: "end", rise, fall,
          })
        : AutoMovieMotionHumanTrunk.crouch({
            depth: move.depth, pitch: move.pitch, start: "start", end: "end", rise, fall,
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
    return contactSequence(
      "grapple",
      {
        phases: [
          {
            name: "approach",
            length: props.approach,
            fixed: true,
            event: false,
          },
          { name: "accent", length: props.hold, fixed: true },
          { name: "release", length: props.withdraw, fixed: true },
        ],
        names: { end: "settled" },
      },
      parts,
      "accent",
      props,
    );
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
    parts.push(
      AutoMovieMotionHumanMeeting.link({
        partner: props.partner,
        holds: props.holds,
        role: "lead",
        start: "ready",
        end: "relax",
      }),
    );
    return contactPlay("clinch", props, parts, "ready", "relax");
  }

  /**
   * One arm round the partner's neck, the forearm across it, and the other palm on the
   * back of the head.
   */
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

  /**
   * Close a hand in the partner's hair, keep it there while the head gives, and follow the
   * staged pull. {@link hairPulled} is the partner's side: the head goes and the hand goes
   * with it, so nobody's hair is torn at.
   *
   * @todo Waits for the load of a grip on another body. The pull of the hand then moves the
   *   partner's head, and `hairPulled` states only how far it gives.
   */
  export function hairPull(props: IHairPull): IAutoMovieMotionHumanPlay {
    return contactSequence(
      "hairPull",
      {
        phases: [
          {
            name: "approach",
            length: props.approach,
            fixed: true,
            event: false,
          },
          { name: "ready", length: props.hold, fixed: true },
          { name: "relax", length: props.withdraw, fixed: true },
        ],
        names: { relax: "strokeEnd" },
      },
      [
        AutoMovieMotionHumanReach.arm({
          side: props.side,
          back: "end",
          stages: [
            {
              type: "goal",
              touch: true,
              start: "ready",
              goal: {
                effector: { type: "hand", side: props.side, surface: "palm" },
                target: props.target,
                align: "contact",
                track: "live",
              },
            },
            ...(props.pull ? [props.pull] : []),
          ],
        }),
        AutoMovieMotionHumanHand.close({
          side: props.side,
          target: props.target,
          start: "ready",
          end: "relax",
          open: { start: "start" },
        }),
      ],
      "ready",
    );
  }

  export interface IHairPull extends IGrab {
    /** Where the closed hand goes next; it stays with the hair when absent. */
    pull?: IAutoMovieMotionHumanReach.IStage<string>;
  }

  export interface IHairPulled extends Timing {
    /** The place of the head that is held. */
    point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>;

    /** Where that place is drawn to. The hips and the spine share the way. */
    to: IAutoMovieMotionFrameTarget;

    /** Seconds the head takes to get there, of the `hold`. */
    draw: number;
  }

  /** The partner of a {@link hairPull}, on its clock: the head goes where it is drawn and comes back. */
  export function hairPulled(props: IHairPulled): IAutoMovieMotionHumanPlay {
    return contactSequence(
      "hairPulled",
      {
        phases: [
          {
            name: "approach",
            length: props.approach,
            fixed: true,
            event: false,
          },
          { name: "ready", length: props.draw, fixed: true },
          { name: "drawn", length: props.hold - props.draw, fixed: true },
          { name: "relax", length: props.withdraw, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanTrunk.head({
          goal: {
            effector: { type: "head", point: props.point },
            target: props.to,
            align: "frame",
            track: "frozen",
          },
          start: "ready",
          time: "drawn",
          holdEnd: "relax",
          end: "end",
          lean: true,
        }),
      ],
      "drawn",
    );
  }

  function grip(
    name: string,
    props: IGrab,
    stages: readonly IAutoMovieMotionHumanReach.IStage<string>[],
  ): IAutoMovieMotionHumanPlay {
    return contactSequence(
      name,
      {
        phases: [
          {
            name: "approach",
            length: props.approach,
            fixed: true,
            event: false,
          },
          { name: "ready", length: props.hold, fixed: true },
          { name: "relax", length: props.withdraw, fixed: true },
        ],
        names: { relax: "strokeEnd" },
      },
      [
        AutoMovieMotionHumanGrip.on({
          side: props.side,
          target: props.target,
          start: "start",
          time: "ready",
          freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
          release: "relax",
          back: "end",
          stages,
        }),
      ],
      "ready",
    );
  }
}
