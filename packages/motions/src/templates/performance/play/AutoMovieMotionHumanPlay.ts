import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { WORLD_FRAME } from "../../../internal/play/WORLD_FRAME";
import { contactPlay } from "../../../internal/play/contactPlay";
import { heldDrive } from "../../../internal/play/heldDrive";
import { signRound } from "../../../internal/play/signRound";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { heldPlace } from "../../../internal/work/heldPlace";
import { pressedBeat } from "../../../internal/work/pressedBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip as Grip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const { other } = AutoMovieMotionHumanSide;

/** A round of rock, paper, scissors for one hand, moves at a board game and the handling of playing cards. */
export namespace AutoMovieMotionHumanPlay {
  export type Sign = signRound.Sign;

  /** One player's round. */
  export interface IRockPaperScissors
    extends
      Omit<signRound.IProps, "seconds">,
      IAutoMovieMotionHumanTemplateParams {
    readonly seconds: signRound.IProps["seconds"] & {
      /**
       * The sign stays up.
       *
       * @exclusiveMinimum 0
       */
      readonly hold: number;

      /**
       * Until the hands are back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };

    /**
     * Seconds in which a gesture that starts while the hand goes back takes over from it. Such
     * a gesture waits for the end when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly blend?: number;
  }

  /**
   * Play one player's round of rock, paper, scissors: the fist is raised, comes down as often
   * as the author says and opens into the sign on the next way down.
   *
   * The fist is raised at `shake`, down at `pump1` and so on, and up again at `pump1Up`. The
   * sign is there at `reveal` and goes at `revealLeave`.
   *
   * @param props The hand, the sign, the places of the hand and the seconds.
   * @returns The play. Two players who enter together with the same seconds show their signs together.
   */
  export function rockPaperScissors(
    props: IRockPaperScissors,
  ): IAutoMovieMotionHumanPlay {
    const { seconds, blend, manner, ...round } = props;
    const beats = signRound({ ...round, seconds });
    const { clock, operations } = handPhrase({
      beats: beats.map((beat, i) =>
        i === beats.length - 1 ? { ...beat, hold: seconds.hold } : beat,
      ),
      retract: seconds.withdraw,
      ...(manner === undefined ? {} : { manner }),
    });
    const play = contactPlay.sequence(
      "rockPaperScissors",
      clock,
      operations,
      "reveal",
    );
    return blend === undefined
      ? play
      : {
          ...play,
          binding: {
            ...play.binding,
            interrupts: {
              gesture: [
                {
                  window: { start: "revealLeave", end: 1 },
                  kind: "inertialize",
                  entry: 0,
                  blend,
                },
              ],
            },
          },
        };
  }

  /** A round in the free air. The numbers are authored choices in the player's own measures. */
  export const SIGN_ROUND = {
    pumps: 3,
    raised: {
      out: 0.6,
      up: 0.1,
      ahead: 1,
      fingers: { x: 0, y: 0, z: 1 },
      palm: { x: -1, y: 0, z: 0 },
    },
    lowered: { out: 0.6, up: -0.4, ahead: 1.05 },
    seconds: {
      raise: 0.6,
      down: 0.25,
      up: 0.25,
      show: 0.3,
      hold: 1,
      withdraw: 0.6,
    },
  } as const satisfies Omit<IRockPaperScissors, "side" | "sign">;

  /** A piece goes from its square to another one, over the pieces between them. */
  export interface IPieceMove extends IAutoMovieMotionHumanTemplateParams {
    readonly hand: AutoMovieHumanSide;

    readonly piece: IAutoMoviePropRef<"grip" | "base">;

    /** The square it stands on. */
    readonly from: IAutoMovieMotionFrameTarget;

    /** The square it goes to. */
    readonly to: IAutoMovieMotionFrameTarget;

    /**
     * Metres it is lifted straight up from its square and let straight down on the other
     * one: more than the height of the tallest piece on the way.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /** The piece that stands on `to` and is taken off first; none when absent. */
    readonly captured?: {
      readonly piece: IAutoMoviePropRef<"grip" | "base">;

      /** Where it is set down. */
      readonly aside: IAutoMovieMotionFrameTarget;
    };

    /** The clock pressed with the same hand after the move; none when absent. */
    readonly clock?: Omit<pressedBeat.IPressed, "name" | "hand" | "keys"> & {
      /** The player's own button, which is a site on the joint of the same name. */
      readonly button: string;
    };

    /** The rest of the body meanwhile, such as what the eyes are on. */
    readonly body?: besides.IBody;

    readonly seconds: IPieceMove.ISeconds;
  }

  /** Companion types of {@link IPieceMove}. */
  export namespace IPieceMove {
    export interface ISeconds {
      /**
       * To a piece; the performer's `style.transport` when absent.
       *
       * @exclusiveMinimum 0
       */
      readonly reach?: number;

      /**
       * Straight up, and again straight down.
       *
       * @exclusiveMinimum 0
       */
      readonly lift: number;

      /**
       * Across the board.
       *
       * @exclusiveMinimum 0
       */
      readonly carry: number;

      /**
       * Until the hand is open and back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    }
  }

  /**
   * Take a piece from one place to another, with a capture before it and the clock after it.
   *
   * A piece rises straight off its square and comes straight down on the other one. The
   * squares stay the author's, such as the sites of a board.
   *
   * @param props The piece, its two squares, the lift and what goes with the move.
   * @returns The play. The piece is held from `pieceTaken` and stands at `piecePlaced`; a
   *   captured one is held from `capturedTaken` and lies at `capturedPlaced`.
   */
  export function movePiece(
    { hand, piece, from, to, lift, captured, clock, body, seconds, manner }: IPieceMove,
  ): IAutoMovieMotionHumanPlay {
    /** One piece over the board, straight up and straight down. */
    const carried = (
      name: string, prop: string, square: IAutoMovieMotionFrameTarget, onto: IAutoMovieMotionFrameTarget, stays: boolean,
    ): handledBeat.IHandled => ({
      name,
      prop,
      hand,
      start: {
        type: "taken",
        grip: "grip",
        ...(seconds.reach === undefined ? {} : { reach: seconds.reach }),
      },
      stops: [
        {
          name: `${name}Lifted`,
          seconds: seconds.lift,
          move: { type: "at", site: "base", target: raised(square, lift) },
        },
        {
          name: `${name}Over`,
          seconds: seconds.carry,
          move: { type: "at", site: "base", target: raised(onto, lift) },
        },
      ],
      place: {
        target: { type: "rest", on: onto },
        via: "base",
        seconds: seconds.lift,
        withdraw: seconds.withdraw,
        ...(stays ? { stays: true } : {}),
      },
    });
    const first: string = captured === undefined ? "start" : "cleared";
    const last: string = clock === undefined ? "end" : "toClock";
    return workPlay({
      name: "movePiece",
      decisive: "piecePlaced",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        ...(captured === undefined ? [] : [handledBeat(carried("captured", captured.piece, to, captured.aside, true), "start", first)]),
        handledBeat(
          carried("piece", piece, from, to, clock !== undefined),
          first,
          last,
        ),
        ...(clock === undefined ? [] : [pressedBeat({ ...clock, name: "clock", hand, keys: [clock.button] }, last, "end")]),
        {
          phases: [],
          operations: besides({
            ...body,
            reached: captured === undefined ? "pieceTaken" : "capturedTaken",
            leave: "piecePlaced",
          }),
        },
      ],
    });
  }

  /** One hand shakes the dice it holds and lets them roll over the table. */
  export interface IDiceRoll extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that holds every die as the act opens. */
    readonly hand: AutoMovieHumanSide;

    /**
     * @minItems 1
     */
    readonly dice: readonly {
      readonly prop: string;

      /** Metres a second as it leaves the hand: `x` to the performer's left, `y` up and `z` ahead. */
      readonly velocity: IAutoMovieVector3;
    }[];

    /** Where the closed hand is shaken, and how often. */
    readonly shake: { readonly at: IHandPlace; readonly to: IHandPlace } & IHandPhrase.IRepeat;

    /** Where the hand opens over the table, and how far it follows the dice, in forearm lengths. */
    readonly throw: { readonly at: IHandPlace; readonly follow: number };

    readonly seconds: {
      /**
       * To the place where it is shaken.
       *
       * @exclusiveMinimum 0
       */
      readonly raise: number;

      /**
       * From there down over the table.
       *
       * @exclusiveMinimum 0
       */
      readonly sweep: number;

      /**
       * Of the follow-through with the open hand.
       *
       * @exclusiveMinimum 0
       */
      readonly follow: number;

      /**
       * Until the hand is back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };
  }

  /**
   * Shake dice in the hand that holds them and let them roll.
   *
   * @param props The dice with their speeds, the places of the hand and the seconds.
   * @returns The play. The hand is shaken from `shake` to `shaken` and lets go at `rolled`. The
   *   compiler carries each die from there.
   */
  export function rollDice(
    { hand, dice, shake, throw: over, seconds, manner }: IDiceRoll,
  ): IAutoMovieMotionHumanPlay {
    const { at, to, count, cycle } = shake;
    const goal = (place: IHandPlace) => ({
      effector: { type: "hand", side: hand, surface: "palm" },
      target: handPlace(hand, place),
      align: "frame",
    }) as const;
    const [lead, ...others] = dice;
    const launch = (die: IDiceRoll["dice"][number]) => ({
      prop: die.prop,
      sides: [hand],
      time: "rolled",
      aim: {
        type: "velocity" as const,
        velocity: die.velocity,
        frame: { type: "root" as const },
      },
    });
    return workPlay({
      name: "rollDice", decisive: "rolled", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: seconds.raise },
          { name: "shake", length: { type: "paced", amount: count, pace: { amount: 1, seconds: cycle } }, fixed: true },
          { name: "shaken", length: seconds.sweep, fixed: true },
          { name: "rolled", length: seconds.follow, fixed: true },
          { name: "followed", length: seconds.withdraw },
        ],
        operations: [
          Custody.prepareLaunch<string>({
            ...launch(lead!),
            swing: {
              start: "start",
              stages: [
                { type: "goal", start: "shake", goal: goal(at) },
                {
                  type: "stroke", start: "shake", end: "shaken", count, events: "rattle",
                  stroke: { type: "between", from: goal(at), to: goal(to) },
                },
                // The throw leaves from where the shaking began.
                { type: "goal", start: "shaken", goal: goal(at) },
              ],
              point: handPlace(hand, over.at), landmark: "prop",
              follow: { shares: { forearm: over.follow } }, end: "followed",
            },
          }),
          ...others.map((die) => Custody.prepareLaunch<string>(launch(die))),
          Hand.shape<string>({ side: hand, shape: "flat", start: "rolled", end: "followed" }),
        ],
      }],
    });
  }

  /** A square's own frame, metres above it. */
  function raised(
    square: IAutoMovieMotionFrameTarget,
    metres: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: square,
      axes: "world",
      transform: {
        position: { x: 0, y: metres, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }

  /** A roll at a table before the performer. The numbers are authored choices. */
  export const DICE = {
    shake: {
      at: {
        out: 0.4,
        up: -0.1,
        ahead: 0.75,
        fingers: { x: -0.4, y: 0.2, z: 1 },
        palm: { x: -1, y: 0, z: 0 },
      },
      to: {
        out: 0.4,
        up: -0.25,
        ahead: 0.8,
        fingers: { x: -0.4, y: 0, z: 1 },
        palm: { x: -1, y: 0, z: 0 },
      },
      count: 3,
      cycle: 0.3,
    },
    throw: {
      at: {
        out: 0.35,
        up: -0.7,
        ahead: 1.1,
        fingers: { x: 0, y: 0, z: 1 },
        palm: { x: -0.3, y: -1, z: 0 },
      },
      follow: 0.3,
    },
    seconds: { raise: 0.6, sweep: 0.35, follow: 0.35, withdraw: 0.6 },
  } as const satisfies Omit<IDiceRoll, "hand" | "dice">;

  /** Where a thumb pad is at one half of a deck, +Y out of the edge toward the pad. */
  export interface ICorner {
    /** The corner is held up off the table. */
    readonly up: IAutoMovieMotionFrameTarget;

    /** All its cards have run down. */
    readonly down: IAutoMovieMotionFrameTarget;
  }

  /**
   * The deck lies on the table and is cut in two, which run into each other under the thumbs
   * and are pushed together again.
   */
  export interface IRiffle extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that draws the upper half, the way that half slides; the other one keeps the lower half in its place. */
    readonly draws: AutoMovieHumanSide;

    readonly deck: IAutoMoviePropRef<"leftHalf" | "rightHalf" | "cut">;

    /**
     * Metres the upper half is drawn off the lower one.
     *
     * @exclusiveMinimum 0
     */
    readonly cut: number;

    /**
     * The thumb pads at the near corners of the two halves.
     *
     * @todo Waits for cards that bend and run into one another under a load. Then the thumbs
     *   lift the corners and the halves close into one deck, instead of one slider that
     *   draws the upper half off and lays it back.
     */
    readonly corners: Readonly<Record<"upper" | "lower", ICorner>>;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly times: number;

    /** The rest of the body meanwhile, such as what the eyes are on. */
    readonly body?: besides.IBody;

    readonly seconds: {
      /**
       * To the deck.
       *
       * @exclusiveMinimum 0
       */
      readonly reach: number;

      /**
       * Of the cut.
       *
       * @exclusiveMinimum 0
       */
      readonly cut: number;

      /**
       * The cards run off the thumbs.
       *
       * @exclusiveMinimum 0
       */
      readonly riffle: number;

      /**
       * Of the push that closes the deck.
       *
       * @exclusiveMinimum 0
       */
      readonly push: number;

      /**
       * Until the hands are back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };
  }

  /** The deck stands on edge in one hand while the other one draws packets off it and drops them back. */
  export interface IOverhand extends IAutoMovieMotionHumanTemplateParams {
    readonly deck: IAutoMoviePropRef<"leftHalf" | "rightHalf" | "cut">;

    /** The hand that draws the packets; the other one holds the deck by its lower half as the act opens. */
    readonly hand: AutoMovieHumanSide;

    /** Where the lower half is held meanwhile, on the holding hand's side. */
    readonly at: heldPlace.IPlace;

    /**
     * Metres each packet is drawn, in order.
     *
     * @minItems 1
     */
    readonly packets: readonly number[];

    /** The rest of the body meanwhile, such as what the eyes are on. */
    readonly body?: besides.IBody;

    readonly seconds: {
      /**
       * To the deck.
       *
       * @exclusiveMinimum 0
       */
      readonly reach: number;

      /**
       * Of one packet out, and again back.
       *
       * @exclusiveMinimum 0
       */
      readonly packet: number;

      /**
       * The hand stays on the closed deck.
       *
       * @exclusiveMinimum 0
       */
      readonly settle: number;

      /**
       * Until the hands are back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };
  }

  /** Both hands take the deck, tap its edge on the table and lay it down again. */
  export interface ISquareDeck extends IAutoMovieMotionHumanTemplateParams {
    readonly deck: IAutoMoviePropRef<"leftHalf" | "rightHalf">;

    /** What each hand holds: a half of the deck, and how many metres from the middle of its length along the deck's +Z. */
    readonly holds: Readonly<Record<AutoMovieHumanSide, { readonly site: "leftHalf" | "rightHalf"; readonly along: number }>>;

    /** Where the deck lies, before and after. */
    readonly rest: IAutoMovieMotionFrameTarget;

    /** The deck on its edge over the table. */
    readonly above: IAutoMovieMotionFrameTarget;

    /** The deck with that edge on the table. */
    readonly edge: IAutoMovieMotionFrameTarget;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly taps: number;

    /** The rest of the body meanwhile, such as what the eyes are on. */
    readonly body?: besides.IBody;

    readonly seconds: {
      /**
       * To the deck.
       *
       * @exclusiveMinimum 0
       */
      readonly reach: number;

      /**
       * Up onto its edge, and down again at the end.
       *
       * @exclusiveMinimum 0
       */
      readonly turn: number;

      /**
       * Down in a tap, and again up.
       *
       * @exclusiveMinimum 0
       */
      readonly tap: number;

      /**
       * Until the hands are back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };
  }

  /** A hand of cards is raised to the eyes and fanned, and a card is drawn out of it and played. */
  export interface IFanCards extends IAutoMovieMotionHumanTemplateParams {
    readonly cards: IAutoMoviePropRef<"pinch" | "slot" | "fan">;

    /** The hand that holds the cards at `pinch` as the act opens. */
    readonly holds: AutoMovieHumanSide;

    /** Where they are held: +Y out of the pinched edge, +Z along it. */
    readonly at: heldPlace.IPlace;

    /** Degrees the outer card is turned from the middle one. */
    readonly spread: number;

    /** The card the free hand draws and plays; none when absent. */
    readonly draw?: {
      /** A card of its own, which stands in the fan. */
      readonly card: IAutoMoviePropRef<"grip" | "base">;

      /** Where it is clear of the fan. */
      readonly clear: IAutoMovieMotionFrameTarget;

      /** Where it is laid, with the side up that faces +Y of the target. */
      readonly onto: IAutoMovieMotionFrameTarget;

      readonly seconds: {
        /**
         * To the card; the performer's `style.transport` when absent.
         *
         * @exclusiveMinimum 0
         */
        readonly reach?: number;

        /**
         * Out of the fan.
         *
         * @exclusiveMinimum 0
         */
        readonly draw: number;

        /**
         * To the table.
         *
         * @exclusiveMinimum 0
         */
        readonly play: number;

        /**
         * Until the hand is back.
         *
         * @exclusiveMinimum 0
         */
        readonly withdraw: number;
      };
    };

    /** The rest of the body while the player thinks; the eyes are on the cards. */
    readonly body?: Omit<besides.IBody, "gaze">;

    readonly seconds: {
      /**
       * Up to the eyes.
       *
       * @exclusiveMinimum 0
       */
      readonly raise: number;

      /**
       * The free hand goes to the outer card.
       *
       * @exclusiveMinimum 0
       */
      readonly reach: number;

      /**
       * Of the fan.
       *
       * @exclusiveMinimum 0
       */
      readonly spread: number;

      /**
       * The free hand lets go and is back.
       *
       * @exclusiveMinimum 0
       */
      readonly leave: number;

      /**
       * The player looks at the cards.
       *
       * @exclusiveMinimum 0
       */
      readonly think: number;

      /**
       * The cards go down again.
       *
       * @exclusiveMinimum 0
       */
      readonly lower: number;
    };
  }

  /**
   * Shuffle a deck on the table by letting the corners of its two halves run into each other.
   *
   * @param props The deck, the hand that cuts it, the corners and the seconds.
   * @returns The play. The halves are apart at `cut1`, have run together at `run1` and are one deck at
   *   `closed1`, and so on.
   */
  export function riffleShuffle(
    { deck, draws, cut, corners, times, body, seconds, manner }: IRiffle,
  ): IAutoMovieMotionHumanPlay {
    const rounds: readonly number[] = Array.from(
      { length: times },
      (_, i) => i + 1,
    );
    const phases: Phase[] = [
      { name: "start", length: seconds.reach },
      { name: "taken", length: seconds.cut },
    ];
    const travels: { time: string; travel: number; stop: true }[] = [
      { time: "taken", travel: 0, stop: true },
    ];
    for (const i of rounds) {
      phases.push(
        { name: `cut${i}`, length: seconds.riffle },
        { name: `run${i}`, length: seconds.push },
        {
          name: `closed${i}`,
          length: i === times ? seconds.withdraw : seconds.cut,
        },
      );
      travels.push(
        { time: `cut${i}`, travel: cut, stop: true },
        { time: `run${i}`, travel: cut, stop: true },
        { time: `closed${i}`, travel: 0, stop: true },
      );
    }
    const last: string = `closed${times}`;
    /** The thumb pad holds up the corner and goes down with it, over and over. */
    const thumbed = (side: AutoMovieHumanSide, { up, down }: ICorner) => Hand.sequence<string>(
      {
        side,
        prop: deck,
        start: "taken",
        back: last,
        keys: rounds.flatMap((i) => [
          {
            time: `cut${i}`,
            digits: [{ type: "contact", digit: "thumbPad", target: up }],
            stop: true,
          },
          {
            time: `run${i}`,
            digits: [{ type: "contact", digit: "thumbPad", target: down }],
            stop: true,
          },
        ]),
      },
    );
    const keeps: AutoMovieHumanSide = other(draws);
    return workPlay({
      name: "riffleShuffle", decisive: "closed1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases,
        operations: [
          Grip.on<string>({
            target: { type: "site", entity: deck, site: "leftHalf" }, side: keeps, start: "start", time: "taken", release: last, back: "end", take: false,
          }),
          ...heldDrive({
            prop: deck, articulation: "cut", handle: "rightHalf", side: draws, keys: travels, start: "start", time: "taken", release: last, end: "end",
          }),
          thumbed(draws, corners.upper), thumbed(keeps, corners.lower), ...besides({ ...body, reached: "taken", leave: last }),
        ],
      }],
    });
  }

  /**
   * Shuffle a deck in one hand by drawing packets off it and dropping them back.
   *
   * @param props The deck, the hands, the packets and the seconds.
   * @returns The play. A packet is out at `drawn1` and back at `dropped1`, and so on.
   */
  export function overhandShuffle(
    { deck, hand, at, packets, body, seconds, manner }: IOverhand,
  ): IAutoMovieMotionHumanPlay {
    const holding: AutoMovieHumanSide = other(hand);
    return workPlay({
      name: "overhandShuffle",
      decisive: "dropped1",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        drivenBeat(
          {
            name: "packet",
            prop: deck,
            articulation: "cut",
            handle: "rightHalf",
            hand,
            reach: seconds.reach,
            travels: packets.flatMap((metres, i) => [
              { name: `drawn${i + 1}`, travel: metres, seconds: seconds.packet },
              { name: `dropped${i + 1}`, travel: 0, seconds: seconds.packet },
            ]),
            settle: seconds.settle,
            withdraw: seconds.withdraw,
          },
          "start",
          "end",
        ),
        {
          phases: [],
          operations: [
            Reach.arm<string>({
              side: holding,
              start: "start",
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "packetHeld",
                  end: "packetLeft",
                  goal: {
                    effector: { type: "held", prop: deck, site: "leftHalf" },
                    target: heldPlace(holding, at),
                    align: "frame",
                  },
                },
              ],
            }),
            ...besides({ ...body, reached: "packetHeld", leave: "packetLeft" }),
          ],
        },
      ],
    });
  }

  /**
   * Take a deck in both hands, tap its edge even on the table and lay it down.
   *
   * @param props The deck, its attitudes, the taps and the seconds.
   * @returns The play. The edge strikes at `tap1`, and so on, and the deck lies again at `laid`.
   */
  export function squareDeck(
    { deck, holds, rest, above, edge, taps, body, seconds, manner }: ISquareDeck,
  ): IAutoMovieMotionHumanPlay {
    const strokes: readonly number[] = Array.from(
      { length: taps },
      (_, i) => i + 1,
    );
    return workPlay({
      name: "squareDeck", decisive: "tap1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: seconds.reach }, { name: "taken", length: seconds.turn }, { name: "turned", length: seconds.tap },
          ...strokes.flatMap((i): readonly Phase[] => [
            { name: `tap${i}`, length: seconds.tap }, { name: `tap${i}Up`, length: i === taps ? seconds.turn : seconds.tap },
          ]),
          { name: "laid", length: seconds.withdraw },
        ],
        operations: [
          Custody.share<string>({
            prop: deck, approach: "together", frame: WORLD_FRAME,
            holders: [
              { side: "left", ...holds.left, start: "taken", end: "laid" },
              { side: "right", ...holds.right, start: "taken", end: "laid" },
            ],
            path: [
              { time: "taken", pose: rest }, { time: "turned", pose: above },
              ...strokes.flatMap((i) => [{ time: `tap${i}`, pose: edge }, { time: `tap${i}Up`, pose: above }]),
              { time: "laid", pose: rest },
            ],
          }),
          ...besides({ ...body, reached: "taken", leave: "laid" }),
        ],
      }],
    });
  }

  /**
   * Raise a hand of cards, fan it, look at it, and play a card out of it.
   *
   * @param props The cards, where they are held, the fan, the card that is played and the seconds.
   * @returns The play. The cards are up at `shown` and fanned from `fanned`. The card is clear of them at
   *   `cardClear` and lies at `cardPlaced`.
   */
  export function fanCards(
    { cards, holds, at, spread, draw, body, seconds, manner }: IFanCards,
  ): IAutoMovieMotionHumanPlay {
    const free: AutoMovieHumanSide = other(holds);
    const thought: string = draw === undefined ? "lowered" : "toCard";
    return workPlay({
      name: "fanCards", decisive: "fanned", ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            { name: "start", length: seconds.raise }, { name: "shown", length: seconds.reach }, { name: "outerHeld", length: seconds.spread },
            { name: "fanned", length: seconds.leave }, { name: "thinking", length: seconds.think },
          ],
          operations: [
            Reach.arm<string>({
              side: holds, start: "start", back: "end",
              stages: [{
                type: "goal", start: "shown", end: "lowered",
                goal: { effector: { type: "held", prop: cards, site: "pinch" }, target: heldPlace(holds, at), align: "frame" },
              }],
            }),
            ...heldDrive({
              prop: cards, articulation: "fan", handle: "slot", side: free,
              keys: [{ time: "outerHeld", travel: 0, stop: true }, { time: "fanned", travel: spread, stop: true }],
              start: "shown", time: "outerHeld", release: "fanned", end: "thinking",
            }),
            ...besides({
              ...body, reached: "shown", leave: "lowered", gaze: { target: { type: "site", entity: cards, site: "slot" }, recruit: "head" },
            }),
          ],
        },
        ...(draw === undefined ? [] : [handledBeat({
          name: "card", prop: draw.card, hand: free,
          start: { type: "taken", grip: "grip", ...(draw.seconds.reach === undefined ? {} : { reach: draw.seconds.reach }) },
          stops: [{ name: "cardClear", seconds: draw.seconds.draw, move: { type: "at", site: "base", target: draw.clear } }],
          place: { target: { type: "rest", on: draw.onto }, via: "base", seconds: draw.seconds.play, withdraw: draw.seconds.withdraw },
        }, thought, "lowered")]),
        { phases: [{ name: "lowered", length: seconds.lower }], operations: [] },
      ],
    });
  }

  /** Usual shuffles of a deck whose cards are 6 cm wide. The numbers are authored choices. */
  export const SHUFFLES = {
    riffle: {
      cut: 0.07,
      times: 2,
      seconds: { reach: 0.8, cut: 0.5, riffle: 0.7, push: 0.5, withdraw: 0.7 },
    },
    overhand: {
      packets: [0.07, 0.05, 0.065, 0.045, 0.07],
      seconds: { reach: 0.6, packet: 0.22, settle: 0.3, withdraw: 0.6 },
    },
  } as const satisfies { riffle: Omit<IRiffle, "deck" | "draws" | "corners">; overhand: Omit<IOverhand, "deck" | "hand" | "at"> };
}
