import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { handPlace } from "../../../internal/gesture/handPlace";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Fingerspelling, mime and stage magic on the entered posture. */
export namespace AutoMovieMotionHumanExpressive {
  /**
   * Spell a word on one hand: its wrist keeps still from the first letter to the last and
   * the digits return after the last display.
   */
  export function fingerspell(props: IFingerspell): IAutoMovieMotionHumanPlay {
    const { side, letters, approach, recover, at } = props;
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
    }, [
      ...(at === undefined ? [] : [held(side, at, "letter.1", "spellingEnded")]),
      AutoMovieMotionHumanHand.sequence({ side, keys, back: "end" }),
    ], `letter.${letters.length}`, "spellingEnded");
  }

  /** Hold the open palm on an imaginary plane without taking support there. */
  export function mimeWall(props: IMimeWall): IAutoMovieMotionHumanPlay {
    const { side, wall, approach, hold, recover } = props;
    return display(
      "mimeWall",
      side,
      {
        phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "wallTouched", length: hold, still: true, fixed: true },
          { name: "wallReleased", length: recover, fixed: true },
        ],
      },
      [
        AutoMovieMotionHumanReach.openPalmReturn({
          side,
          target: wall,
          time: "wallTouched",
          holdEnd: "wallReleased",
        }),
      ],
      "wallTouched",
      "wallReleased",
    );
  }

  /**
   * Make a coin vanish and appear: one hand opens and is empty, and the other, which had
   * the coin all along, comes up and shows it.
   *
   * The empty hand is open from `emptyHandShown` to `displayEnded`. With a `reveal` the
   * coin is up from `coinRevealed` to `revealEnded`. The coin's hand stays as it is before
   * that, and throughout without one.
   */
  export function coinVanishReveal(
    props: ICoinVanishReveal,
  ): IAutoMovieMotionHumanPlay {
    const { side, opening, display: hold, recover, open, coin, at, reveal } = props;
    // The empty hand is back when the coin is up.
    const back: string = reveal === undefined ? "end" : "coinRevealed";
    return display("coinVanishReveal", side, {
      phases: [
        { name: "opening", length: opening, fixed: true, event: false },
        { name: "emptyHandShown", length: hold, still: true, fixed: true },
        ...(reveal === undefined ? [{ name: "displayEnded", length: recover, fixed: true }] : [
          { name: "displayEnded", length: reveal.approach, fixed: true },
          { name: "coinRevealed", length: reveal.hold, still: true, fixed: true },
          { name: "revealEnded", length: recover, fixed: true },
        ]),
      ],
    }, [
      AutoMovieMotionHumanHand.sequence({
        side, back,
        keys: [
          { time: "emptyHandShown", digits: open, stop: true },
          ...(hold > 0 ? [{ time: "displayEnded", digits: open, stop: true }] : []),
        ],
      }),
      ...(at === undefined ? [] : [held(side, at, "emptyHandShown", "displayEnded", "start", back)]),
      ...(reveal === undefined ? []
        : [held(AutoMovieMotionHumanSide.other(side), reveal.at, "coinRevealed", "revealEnded", "displayEnded")]),
    ], reveal === undefined ? "emptyHandShown" : "coinRevealed", reveal === undefined ? "displayEnded" : "revealEnded", coin);
  }

  /** One or more authored digit poses at an instant, each digit named once. */
  export type Handshape = readonly [
    IAutoMovieMotionHumanHandSequencePose,
    ...IAutoMovieMotionHumanHandSequencePose[],
  ];

  /** A word spelled on one hand. */
  export interface IFingerspell {
    /** The free signing hand. */
    side: AutoMovieHumanSide;

    /**
     * Where the hand comes up to and spells, such as {@link SPELLING}. It stays where it
     * was entered, already raised, when absent.
     */
    at?: IHandPlace;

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

  /** The palm of a hand in a place of the air between two instants. */
  function held(
    side: AutoMovieHumanSide,
    at: IHandPlace,
    time: string,
    leave: string,
    start: string = "start",
    back: string = "end",
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanReach.arm<string>({
      side,
      start,
      back,
      stages: [
        {
          type: "goal",
          start: time,
          end: leave,
          goal: {
            effector: {
              type: "hand",
              side,
              surface: at.from !== undefined && "reach" in at.from
                ? "wrist"
                : "palm",
            },
            target: handPlace(side, at),
            align: "frame",
          },
        },
      ],
    });
  }

  function display(
    name: string,
    side: AutoMovieHumanSide,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    gesture: readonly IAutoMovieMotionHumanOperand<string>[],
    decisive: string,
    release: string,
    coin?: string,
  ): IAutoMovieMotionHumanPlay {
    const cut = {
      kind: "inertialize",
      entry: 0,
      window: { start: release, end: 1 },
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
        parts: [{ type: "inputs", name: "gesture", over: ["base"] }],
        policy: { decisive, interrupts: { any: [cut] } },
      },
      binding: { timing, groups: { gesture } },
    };
  }

  /** Ahead of the shoulder with the palm to the reader. An authored choice. */
  export const SPELLING = {
    out: 1,
    up: 0.35,
    ahead: 0.85,
    fingers: { x: 0, y: 1, z: 0.1 },
    palm: { x: -0.2, y: 0, z: 1 },
  } as const satisfies IHandPlace;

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

  /** An empty hand and a coin that the other hand has held from the start. */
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

    /** Where the empty hand is shown, such as {@link EMPTY_HAND}; where it was entered when absent. */
    at?: IHandPlace;

    /** The coin brought up by the other hand after the empty one; it stays hidden when absent. */
    reveal?: {
      /**
       * Positive seconds in which the coin comes up and the empty hand goes back.
       *
       * @exclusiveMinimum 0
       */
      approach: number;

      /**
       * Positive seconds the coin is shown.
       *
       * @exclusiveMinimum 0
       */
      hold: number;

      /** Where the palm of the coin's hand is then. Its fingers keep the grip it was entered with. */
      at: IHandPlace;
    };

    /**
     * Positive seconds to restore the entry angles of the hand shown last.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** The empty palm turned to the audience before its own shoulder. An authored choice. */
  export const EMPTY_HAND = {
    out: 1.1,
    up: 0.2,
    ahead: 1,
    fingers: { x: 0.1, y: 1, z: 0.3 },
    palm: { x: 0, y: 0, z: 1 },
  } as const satisfies IHandPlace;

  /** The coin at the fingertips, held up before the face. The numbers are authored choices. */
  export const COIN_REVEAL = {
    approach: 0.5,
    hold: 1,
    at: {
      out: 0.8,
      up: 0.5,
      ahead: 0.95,
      fingers: { x: -0.2, y: 1, z: 0.3 },
      palm: { x: -0.5, y: 0, z: 1 },
    },
  } as const satisfies NonNullable<ICoinVanishReveal["reveal"]>;
}
