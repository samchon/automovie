import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Fine work on small surfaces and held objects. */
export namespace AutoMovieMotionHumanFingerActs {
  /** Enter the taps in playback order. A held screen carries the free wrist. */
  export function text(
    { taps, settle, held, blend }: IText,
  ): IAutoMovieMotionHumanPlay {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    const keys: Record<AutoMovieHumanSide, IAutoMovieMotionHumanHand.ISequenceKey<string>[]> = {
      left: [],
      right: [],
    };
    const last = `tap${taps.length}`;
    for (const [index, tap] of taps.entries()) {
      const time = `tap${index + 1}`;
      phases.push(
        {
          name: index === 0 ? "approach" : `tap${index}Lifted`,
          length: tap.approach,
          fixed: true,
          event: index !== 0,
        },
        { name: time, length: tap.dwell, fixed: true },
        { name: time + "Released", length: tap.lift, fixed: true },
      );
      const pad = {
        type: "contact",
        digit: "thumbPad",
        target: tap.key,
      } as const;
      keys[tap.side].push(
        { time, digits: [pad], stop: true },
        {
          time: time + "Released",
          digits: [{ ...pad, hold: false }],
          stop: true,
        },
        {
          time: time + "Lifted",
          digits: [{ ...pad, target: tap.hover, hold: false }],
        },
      );
    }
    phases.push({ name: last + "Lifted", length: settle, fixed: true });
    if (held !== undefined) {
      const side = taps[0].side;
      if (held.move !== undefined)
        parts.push(Custody.move({
          prop: held.prop, lead: side === "left" ? "right" : "left", frame: held.move.frame,
          path: [
            { time: "start", pose: { type: "root", entity: held.prop } },
            { time: last, pose: held.move.pose },
          ],
        }));
      parts.push(
        Reach.arm({
          side,
          start: "start",
          back: "end",
          stages: [
            {
              type: "goal",
              start: "tap1",
              end: last + "Lifted",
              goal: {
                effector: { type: "hand", side, surface: "wrist" },
                align: "frame",
                target: {
                  type: "offset",
                  of: { type: "site", entity: held.prop, site: held.screen },
                  transform: held.wrist,
                },
              },
            },
          ],
        }),
      );
    }
    for (const side of ["left", "right"] as const)
      if (keys[side].length !== 0)
        parts.push(Hand.sequence({ side, keys: keys[side], back: "end" }));
    return play("text", last, { phases }, parts, last + "Lifted", blend);
  }

  /** Pinch the edge and drive its native page hinge by the signed angle in degrees. */
  export function turnPage(p: ITurnPage): IAutoMovieMotionHumanPlay {
    return play(
      "turnPage",
      "pageTurned",
      {
        phases: [
          { name: "approach", length: p.approach, event: false, fixed: true },
          { name: "pageHeld", length: p.turn, fixed: true },
          { name: "pageTurned", length: p.recover, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanGrip.drive({
          target: { type: "site", entity: p.book, site: "page-edge" },
          effector: { type: "hand", side: p.side, surface: "grip" },
          mechanism: { type: "swing", angle: p.angle, toward: "hinge" },
          time: "pageHeld",
          holdEnd: "pageTurned",
          release: "pageTurned",
          end: "end",
        }),
      ],
      "pageTurned",
      p.blend,
    );
  }

  /** Land an already pinched card on its mark, release it and return empty. */
  export function dealCard(p: IPiecePlacement): IAutoMovieMotionHumanPlay {
    return place(p, "dealCard", "cardLanded", "cardDealt");
  }

  /** Count one separately held note or coin at release. */
  export function countMoney(p: IPiecePlacement): IAutoMovieMotionHumanPlay {
    return place(p, "countMoney", "pieceLanded", "pieceCounted");
  }

  /** Complete the in-hand move without an intervening placement or free flight. */
  export function regrasp(
    { prop, side, move, duration, blend }: IRegrasp,
  ): IAutoMovieMotionHumanPlay {
    return play(
      "regrasp",
      "regrasped",
      {
        phases: [{ name: "move", length: duration, event: false, fixed: true }],
        names: { end: "regrasped" },
      },
      [Custody.regrip({ prop, side, move, start: "start", end: "end" })],
      "regrasped",
      blend,
    );
  }

  /** An authored sequence of thumb taps on one supported touchscreen. */
  export interface IText {
    /** Seconds to blend into a stand or walk when a cut is requested. */
    blend?: number;
    /** Taps in playback order. Without `held`, include at least one per thumb. */
    taps: readonly [IThumbTap, IThumbTap, ...IThumbTap[]];

    /**
     * Positive time for the digits and any typing wrist to return, seconds.
     *
     * @exclusiveMinimum 0
     */
    settle: number;

    /** A touchscreen already in the other hand's custody. */
    held?: IHeldText;
  }

  /** The held screen's material frame and the wrist that follows it. */
  export interface IHeldText {
    /** The prop held in one hand at entry. */
    prop: string;
    /** The prop's finite screen surface. Tap and hover frames address this site. */
    screen: string;
    /** The free wrist's target in the screen frame, reached at the first tap. */
    wrist: IAutoMovieRigidTransform;
    /** An optional movement of the prop from entry to the last tap. */
    move?: IHeldFingerTarget;
  }

  /** One contact with a touchscreen key and the lift that follows it. */
  export interface IThumbTap {
    /** The thumb that touches this key. */
    side: AutoMovieHumanSide;

    /** The key's point and outward normal, as a site or an offset on the screen. */
    key: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite>;

    /** The lifted pad's frame above the screen, with +Y pointing toward the pad. */
    hover: IAutoMovieMotionFrameTarget;

    /** Time from the previous lift or the act's start to this tap, seconds. */
    approach: number;

    /**
     * Positive time on the key before release, seconds.
     *
     * @exclusiveMinimum 0
     */
    dwell: number;

    /**
     * Positive time from release to the lifted pad, seconds.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /** A modeled book leaf turned by its precision edge grip. */
  export interface ITurnPage {
    /** Seconds to blend into a stand or walk when a cut is requested. */
    blend?: number;
    /** The supported book with a `page-edge` grip riding its `page` hinge. */
    book: string;

    /** The hand turning the page. */
    side: AutoMovieHumanSide;

    /** Signed hinge movement from the book's entered state, degrees. */
    angle: number;

    /** Time from entry to the closed pinch, seconds. */
    approach: number;

    /**
     * Positive time from closure to the leaf's destination, seconds.
     *
     * @exclusiveMinimum 0
     */
    turn: number;

    /**
     * Positive time to return the released hand to entry, seconds.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** An entered precision grip releasing one rigid piece onto a fixed support. */
  export interface IPiecePlacement {
    /** A distinct card, banknote or coin held by `side` at entry. */
    piece: string;

    /** The hand that holds and places the piece. */
    side: AutoMovieHumanSide;

    /** A bearing site on the piece. Its origin is used when omitted. */
    bearing?: string;

    /** The fixed frame the bearing site or origin must meet at landing. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds from entry to landing. */
    approach: number;

    /** Seconds to keep the grip after landing, zero or greater. */
    hold: number;

    /** Seconds from release to the placing hand's return. */
    recover: number;

    /** Straight last stretch down onto the support along its normal, metres. */
    setback: number;

    /** Straight first stretch of the hand back off the support, metres. */
    retreat: number;
  }

  /** A held object moved within or with the hand that holds it. */
  export interface IRegrasp {
    /** Seconds to blend into a stand or walk when a cut is requested. */
    blend?: number;
    /** The object, held by `side` at entry. */
    prop: string;

    /** The hand that holds it. */
    side: AutoMovieHumanSide;

    /** How the object moves in or with the hand. */
    move: IAutoMovieMotionHumanCustody.IRegripMove;

    /**
     * Positive time from entry to the closed new grip, seconds.
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }

  function place(
    p: IPiecePlacement,
    name: string,
    landed: string,
    released: string,
  ): IAutoMovieMotionHumanPlay {
    return play(
      name,
      released,
      {
        phases: [
          { name: "approach", length: p.approach, event: false, fixed: true },
          { name: landed, length: p.hold, fixed: true },
          { name: released, length: p.recover, fixed: true },
        ],
      },
      [
        Custody.place({
          prop: p.piece,
          side: p.side,
          target: { type: "rest", on: p.target },
          ...(p.bearing === undefined ? {} : { via: p.bearing }),
          setback: p.setback,
          retreat: p.retreat,
          start: "start",
          time: landed,
          holdEnd: released,
          end: "end",
        }),
      ],
    );
  }

  function play(
    name: string,
    decisive: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    parts: readonly IAutoMovieMotionHumanOperand<string>[],
    cut?: string,
    blend?: number,
  ): IAutoMovieMotionHumanPlay {
    const transition = cut === undefined || blend === undefined
      ? undefined
      : { window: { start: cut, end: 1 }, kind: "inertialize", entry: 0, blend } as const;
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "work", over: ["base"], chained: true }],
        policy: { decisive },
      },
      binding: {
        timing,
        groups: { work: parts },
        ...(transition === undefined ? {} : { interrupts: { any: [transition] } }),
      },
    };
  }

  /** The desired held prop pose in its authored reference frame. */
  interface IHeldFingerTarget {
    /** The reference frame in which the final pose is authored. */
    frame: IAutoMovieMotionFrameTarget;
    /** The prop's final pose in that frame. */
    pose: IAutoMovieRigidTransform;
  }
}
