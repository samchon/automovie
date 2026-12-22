import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Fingerspelling, mime and stage magic on the entered posture. */
export namespace AutoMovieMotionHumanExpressive {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Keep the signing wrist still and return the digits after the last display. */
  export function fingerspell(props: IFingerspell): IPlay {
    const { side, letters, approach, recover } = props;
    const keys = letters.map(({ digits }, index) => ({
      time: `letter.${index + 1}`,
      digits,
      stop: index === letters.length - 1,
    }));
    const last = letters[letters.length - 1]!;
    if (last.duration > 0) {
      keys.push({ time: "spellingEnded", digits: last.digits, stop: true });
    }
    return display("fingerspell", side, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        ...letters.map(({ duration }, index) => ({
          name: keys[index]!.time,
          length: duration,
          fixed: true,
          still: keys[index]!.stop,
        })),
        { name: "spellingEnded", length: recover, fixed: true },
      ],
    }, AutoMovieMotionHumanHand.sequence({ side, keys, back: "end" }),
    `letter.${letters.length}`, "spellingEnded");
  }

  /** Hold the open palm on an imaginary plane without taking support there. */
  export function mimeWall(props: IMimeWall): IPlay {
    const { side, wall, approach, hold, recover } = props;
    return display("mimeWall", side, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "wallTouched", length: hold, still: true, fixed: true },
        { name: "wallReleased", length: recover, fixed: true },
      ],
    }, AutoMovieMotionHumanReach.openPalmReturn({
      side, target: wall, time: "wallTouched", holdEnd: "wallReleased",
    }), "wallTouched", "wallReleased");
  }

  /** Show the empty hand while retaining the other hand's entered coin grip. */
  export function coinVanishReveal(props: ICoinVanishReveal): IPlay {
    const { side, opening, display: hold, recover, open, coin } = props;
    return display("coinVanishReveal", side, {
      phases: [
        { name: "opening", length: opening, fixed: true, event: false },
        { name: "emptyHandShown", length: hold, still: true, fixed: true },
        { name: "displayEnded", length: recover, fixed: true },
      ],
    }, AutoMovieMotionHumanHand.sequence({
      side, back: "end",
      keys: [
        { time: "emptyHandShown", digits: open, stop: true },
        ...(hold > 0 ? [{ time: "displayEnded", digits: open, stop: true }] : []),
      ],
    }), "emptyHandShown", "displayEnded", coin);
  }

  function display(
    name: string,
    side: AutoMovieHumanSide,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    gesture: IAutoMovieMotionHumanOperand,
    decisive: string,
    release: string,
    coin?: string,
  ): IPlay {
    const cut = {
      kind: "inertialize", entry: 0, window: { start: release, end: 1 },
    } as const;
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({
          require: {
            free: [side],
            ...(coin === undefined ? {} : {
              held: [{ prop: coin, side: side === "left" ? "right" : "left" }],
            }),
          },
        }),
        parts: [{ type: "input", name: "gesture", operation: gesture.type, over: ["base"] }],
        policy: { decisive, interrupts: { stand: [cut], walk: [cut] } },
      },
      binding: { timing, operands: { gesture } },
    };
  }

  /** One or more authored digit poses at an instant, each digit named once. */
  export type Handshape = readonly [
    IAutoMovieMotionHumanHandSequencePose,
    ...IAutoMovieMotionHumanHandSequencePose[],
  ];

  /** A one-handed phrase staged at the signing hand's entered wrist. */
  export interface IFingerspell {
    /** The free, already raised signing hand. */
    side: AutoMovieHumanSide;

    /** The handshapes in spelling order. */
    letters: readonly [ILetter, ...ILetter[]];

    /**
     * Positive seconds to form the first handshape from entry.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Positive seconds after the last display to restore the entry angles.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** A handshape keyed at the start of one letter's span. */
  export interface ILetter {
    /** The digit angles for this letter in context. Omitted digits retain their angles. */
    digits: Handshape;

    /**
     * Positive seconds to the next letter's key, or the last letter's display time.
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }

  /** A one-palm fixed point in the imaginary-wall mime. */
  export interface IMimeWall {
    /** The free hand facing the wall. */
    side: AutoMovieHumanSide;

    /** The fixed world frame at the palm point, with +Y pointing out of the wall. */
    wall: IAutoMovieMotionFrameTargetWorld;

    /**
     * Positive seconds to reach the wall.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Nonnegative seconds the palm stays at the wall.
     *
     * @minimum 0
     */
    hold: number;

    /**
     * Positive seconds to withdraw to the entered arm goal.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** An empty-hand reveal with the coin already palmed in the other hand. */
  export interface ICoinVanishReveal {
    /** The free hand that opens. */
    side: AutoMovieHumanSide;

    /** The subject of the coin held by the other hand at entry. */
    coin: string;

    /** The displaying hand's open digit angles. Omitted digits retain their entry angles. */
    open: Handshape;

    /**
     * Positive seconds for the empty hand to open.
     *
     * @exclusiveMinimum 0
     */
    opening: number;

    /**
     * Positive seconds to display the open hand.
     *
     * @exclusiveMinimum 0
     */
    display: number;

    /**
     * Positive seconds to restore the displaying hand's entry angles.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }
}
