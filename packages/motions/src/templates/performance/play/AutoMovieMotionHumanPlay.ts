import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { handPlace } from "../../../internal/gesture/handPlace";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { handDigits } from "../../../internal/hand/handDigits";
import { posedDigit } from "../../../internal/hand/posedDigit";
import { SIGN_FINGERS } from "../../../internal/hand/SIGN_FINGERS";
import { heldDrive } from "../../../internal/play/heldDrive";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { heldPlace } from "../../../internal/work/heldPlace";
import { pressedBeat } from "../../../internal/work/pressedBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip as Grip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanLook as Look } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const { other } = AutoMovieMotionHumanSide;

/** A round of rock, paper, scissors for one hand, moves at a board game and the handling of playing cards. */
export namespace AutoMovieMotionHumanPlay {
  export type Sign = "rock" | "paper" | "scissors";
  export type FingerPose = Readonly<Record<
    IAutoMovieMotionHumanHandSequencePose["digit"],
    Pick<IAutoMovieMotionHumanHandSequencePose, "flexion" | "spread">
  >>;

  export interface IRockPaperScissors {
    side: AutoMovieHumanSide;
    sign: Sign;
    /** The ready fist; a closed fist with the thumb across the fingers when absent. */
    fist?: FingerPose;
    /**
     * The player's own shapes of the signs. A sign left out is a closed fist, a flat hand,
     * or the index and middle finger spread over a thumb that holds the other two.
     */
    signs?: Readonly<Partial<Record<Sign, FingerPose>>>;
    /** Seconds per count and seconds to the peak within a pump. */
    beat: number;
    rise: number;
    /** Seconds showing the sign and returning to the entered pose. */
    hold: number;
    recover: number;
    /** Elbow flexion added at ready and additional flexion at each peak, in degrees. */
    flexion: number;
    pump: number;
    /** Inertialization time for a gesture starting during recovery, in seconds. */
    blend?: number;
  }

  /** Prepare, pump three times and reveal on the next count. */
  export function rockPaperScissors(
    p: IRockPaperScissors,
  ): IAutoMovieMotionHumanPlay {
    const arm = (flexion: number): IAutoMovieMotionHumanPartLimb.IPosture => ({
      root: { x: 0, y: 0, z: 0 }, pitch: 0, yaw: 0, roll: 0, limbs: {},
      joints: { [`${p.side}LowerArm`]: [flexion, 0, 0] },
    });
    const pumps = ["pump1", "pump2", "pump3"];
    const peak = { type: "split", of: p.beat, lead: p.rise, exact: true, take: "rest" } as const;
    const fist = digits(p.side, "rock", p.fist);
    const shown = digits(p.side, p.sign, p.signs?.[p.sign]);
    return {
      name: "rockPaperScissors",
      law: {
        type: "human", base: Base.entered(), timing: { type: "input" },
        parts: [{ type: "inputs", name: "round", over: ["base"] }],
        policy: { decisive: "reveal" },
      },
      binding: {
        ...(p.blend === undefined ? {} : { interrupts: { gesture: [{
          window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend,
        }] } }),
        timing: { phases: [
          { name: "ready", length: p.beat, fixed: true },
          ...pumps.flatMap((name) => [
            { name, length: p.rise, fixed: true },
            { name: name + "Peak", length: peak, fixed: true },
          ]),
          { name: "show", length: p.beat, fixed: true },
          { name: "reveal", length: p.hold, fixed: true },
          { name: "relax", length: p.recover, fixed: true },
        ] },
        groups: {
          round: [
            Pose.keys({
              frame: "entry", channels: [`${p.side}Arm`],
              keys: [
                { time: "start", posture: arm(0) },
                ...pumps.flatMap((time) => [
                  { time, posture: arm(p.flexion) },
                  { time: time + "Peak", posture: arm(p.flexion + p.pump) },
                ]),
                { time: "show", posture: arm(p.flexion) },
                { time: "reveal", posture: arm(p.flexion) },
                { time: "relax", posture: arm(p.flexion) },
                { time: "end", posture: arm(0) },
              ],
            }),
            Hand.sequence({
              side: p.side, back: "end",
              keys: [
                { time: "pump1", digits: fist, stop: true },
                { time: "show", digits: fist, stop: true },
                { time: "reveal", digits: shown, stop: true },
                { time: "relax", digits: shown, stop: true },
              ],
            }),
          ],
        },
      },
    };
  }

  /** The author's shape, or the usual one of a sign. */
  function digits(
    side: AutoMovieHumanSide, sign: Sign, shape?: FingerPose,
  ): readonly IAutoMovieMotionHumanHand.ISequenceDigit[] {
    if (shape === undefined) return handDigits(side, SIGN_FINGERS[sign]);
    return (["thumb", "index", "middle", "ring", "little"] as const).map(
      (digit) => ({ type: "pose", digit, ...shape[digit] }),
    );
  }

  /** The parameters of {@link boardGameMove}. */
  export type IBoardMove = IPieceMove | IDiceRoll;

  /** A piece goes from its square to another one, over the pieces between them. */
  export interface IPieceMove extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "piece";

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

  /** One hand shakes the dice it holds and lets them roll over the table. */
  export interface IDiceRoll extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "dice";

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
   * Make a move at a board game: take a piece to another square, with a capture before it
   * and the clock after it, or roll dice.
   *
   * A piece rises straight off its square and comes straight down on the other one. The
   * squares stay the author's, such as the sites of a board.
   *
   * @param props The move.
   * @returns The play. A piece is held from `pieceTaken` and stands at `piecePlaced`. Dice
   *   leave the hand at `rolled`.
   */
  export function boardGameMove(props: IBoardMove): IAutoMovieMotionHumanPlay {
    return props.type === "piece" ? pieceMoved(props) : diceRolled(props);
  }

  function pieceMoved({ hand, piece, from, to, lift, captured, clock, seconds, manner }: IPieceMove): IAutoMovieMotionHumanPlay {
    /** One piece over the board, straight up and straight down. */
    const carried = (
      name: string, prop: string, square: IAutoMovieMotionFrameTarget, onto: IAutoMovieMotionFrameTarget, stays: boolean,
    ): handledBeat.IHandled => ({
      name, prop, hand, start: { type: "taken", grip: "grip", ...(seconds.reach === undefined ? {} : { reach: seconds.reach }) },
      stops: [
        { name: `${name}Lifted`, seconds: seconds.lift, move: { type: "at", site: "base", target: raised(square, lift) } },
        { name: `${name}Over`, seconds: seconds.carry, move: { type: "at", site: "base", target: raised(onto, lift) } },
      ],
      place: {
        target: { type: "rest", on: onto }, via: "base", seconds: seconds.lift, withdraw: seconds.withdraw,
        ...(stays ? { stays: true } : {}),
      },
    });
    const first: string = captured === undefined ? "start" : "cleared";
    const last: string = clock === undefined ? "end" : "toClock";
    return workPlay({
      name: "boardGameMove", decisive: "piecePlaced", ...(manner === undefined ? {} : { manner }),
      beats: [
        ...(captured === undefined ? [] : [handledBeat(carried("captured", captured.piece, to, captured.aside, true), "start", first)]),
        handledBeat(carried("piece", piece, from, to, clock !== undefined), first, last),
        ...(clock === undefined ? [] : [pressedBeat({ ...clock, name: "clock", hand, keys: [clock.button] }, last, "end")]),
        { phases: [], operations: [Look.at<string>({ target: to, recruit: "head", start: "start", end: "piecePlaced" })] },
      ],
    });
  }

  /** A square's own frame, metres above it. */
  function raised(square: IAutoMovieMotionFrameTarget, metres: number): IAutoMovieMotionFrameTarget {
    return {
      type: "offset", of: square, axes: "world",
      transform: { position: { x: 0, y: metres, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }

  function diceRolled({ hand, dice, shake, throw: over, seconds, manner }: IDiceRoll): IAutoMovieMotionHumanPlay {
    const { at, to, count, cycle } = shake;
    const goal = (place: IHandPlace) => ({
      effector: { type: "hand", side: hand, surface: "palm" }, target: handPlace(hand, place), align: "frame",
    }) as const;
    const [lead, ...others] = dice;
    const launch = (die: IDiceRoll["dice"][number]) => ({
      prop: die.prop, sides: [hand], time: "rolled",
      aim: { type: "velocity" as const, velocity: die.velocity, frame: { type: "root" as const } },
    });
    return workPlay({
      name: "boardGameMove", decisive: "rolled", ...(manner === undefined ? {} : { manner }),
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

  /** A roll at a table before the performer. The numbers are authored choices. */
  export const DICE = {
    shake: {
      at: { out: 0.4, up: -0.1, ahead: 0.75, fingers: { x: -0.4, y: 0.2, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
      to: { out: 0.4, up: -0.25, ahead: 0.8, fingers: { x: -0.4, y: 0, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
      count: 3, cycle: 0.3,
    },
    throw: { at: { out: 0.35, up: -0.7, ahead: 1.1, fingers: { x: 0, y: 0, z: 1 }, palm: { x: -0.3, y: -1, z: 0 } }, follow: 0.3 },
    seconds: { raise: 0.6, sweep: 0.35, follow: 0.35, withdraw: 0.6 },
  } as const satisfies Omit<IDiceRoll, "type" | "hand" | "dice">;

  /** The parameters of {@link shuffleAndFanCards}. */
  export type ICardWork = IRiffle | IOverhand | ISquareDeck | IFanCards;

  /**
   * The deck lies on the table and is cut in two, which run into each other under the thumbs
   * and are pushed together again.
   *
   * The left hand has the lower half, which stays, and the right hand draws the upper one.
   */
  export interface IRiffle extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "riffle";

    readonly deck: IAutoMoviePropRef<"leftHalf" | "rightHalf" | "cut">;

    /**
     * Metres the upper half is drawn off the lower one.
     *
     * @exclusiveMinimum 0
     */
    readonly cut: number;

    /** The bend of a thumb that holds up the corners, and of one that has let them run, in degrees. */
    readonly thumb: { readonly bent: Bend; readonly run: Bend };

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly times: number;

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

  /** The bend of one digit from its root to its tip. */
  type Bend = readonly [number, number, number];

  /** The deck stands on edge in one hand while the other one draws packets off it and drops them back. */
  export interface IOverhand extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "overhand";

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
    readonly type: "squareDeck";

    readonly deck: IAutoMoviePropRef<"leftHalf" | "rightHalf">;

    /** Metres from the middle of the deck's length to each hand; the left hand is toward +Z of the deck. */
    readonly apart: number;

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
    readonly type: "fan";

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
   * Handle playing cards: shuffle the deck in one of two ways, square it, or fan a hand of
   * cards and play one.
   *
   * @param props The work.
   * @returns The play. The deck is closed at `closed1` and so on after each riffle and at
   *   `dropped1` after each packet, and struck at `tap1`. The cards are fanned from `fanned`
   *   and the card lies at `cardPlaced`.
   */
  export function shuffleAndFanCards(props: ICardWork): IAutoMovieMotionHumanPlay {
    switch (props.type) {
      case "riffle": return riffled(props);
      case "overhand": return overhanded(props);
      case "squareDeck": return squared(props);
      case "fan": return fanned(props);
    }
  }

  const DECK = "shuffleAndFanCards";

  function riffled({ deck, cut, thumb, times, seconds, manner }: IRiffle): IAutoMovieMotionHumanPlay {
    const rounds: readonly number[] = Array.from({ length: times }, (_, i) => i + 1);
    const phases: Phase[] = [{ name: "start", length: seconds.reach }, { name: "taken", length: seconds.cut }];
    const travels: { time: string; travel: number; stop: true }[] = [{ time: "taken", travel: 0, stop: true }];
    for (const i of rounds) {
      phases.push(
        { name: `cut${i}`, length: seconds.riffle }, { name: `run${i}`, length: seconds.push },
        { name: `closed${i}`, length: i === times ? seconds.withdraw : seconds.cut },
      );
      travels.push(
        { time: `cut${i}`, travel: cut, stop: true }, { time: `run${i}`, travel: cut, stop: true }, { time: `closed${i}`, travel: 0, stop: true },
      );
    }
    const last: string = `closed${times}`;
    /** The thumb is bent under the corners and lets them run, over and over. */
    const thumbed = (side: AutoMovieHumanSide) => Hand.sequence<string>({
      side, prop: deck, start: "taken", back: last,
      keys: rounds.flatMap((i) => [
        { time: `cut${i}`, digits: [posedDigit("thumb", thumb.bent)], stop: true },
        { time: `run${i}`, digits: [posedDigit("thumb", thumb.run)], stop: true },
      ]),
    });
    return workPlay({
      name: DECK, decisive: "closed1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases,
        operations: [
          Grip.on<string>({
            target: { type: "site", entity: deck, site: "leftHalf" }, side: "left", start: "start", time: "taken", release: last, back: "end", take: false,
          }),
          ...heldDrive({
            prop: deck, articulation: "cut", handle: "rightHalf", side: "right", keys: travels, start: "start", time: "taken", release: last, end: "end",
          }),
          thumbed("left"), thumbed("right"), watched(deck, "topCard"),
        ],
      }],
    });
  }

  function overhanded({ deck, hand, at, packets, seconds, manner }: IOverhand): IAutoMovieMotionHumanPlay {
    const holding: AutoMovieHumanSide = other(hand);
    return workPlay({
      name: DECK, decisive: "dropped1", ...(manner === undefined ? {} : { manner }),
      beats: [
        drivenBeat({
          name: "packet", prop: deck, articulation: "cut", handle: "rightHalf", hand, reach: seconds.reach,
          travels: packets.flatMap((metres, i) => [
            { name: `drawn${i + 1}`, travel: metres, seconds: seconds.packet },
            { name: `dropped${i + 1}`, travel: 0, seconds: seconds.packet },
          ]),
          settle: seconds.settle, withdraw: seconds.withdraw,
        }, "start", "end"),
        {
          phases: [],
          operations: [
            Reach.arm<string>({
              side: holding, start: "start", back: "end",
              stages: [{
                type: "goal", start: "packetHeld", end: "packetLeft",
                goal: { effector: { type: "held", prop: deck, site: "leftHalf" }, target: heldPlace(holding, at), align: "frame" },
              }],
            }),
            watched(deck, "topCard"),
          ],
        },
      ],
    });
  }

  function squared({ deck, apart, rest, above, edge, taps, seconds, manner }: ISquareDeck): IAutoMovieMotionHumanPlay {
    const strokes: readonly number[] = Array.from({ length: taps }, (_, i) => i + 1);
    return workPlay({
      name: DECK, decisive: "tap1", ...(manner === undefined ? {} : { manner }),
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
            prop: deck, approach: "together", frame: { type: "world", transform: ORIGIN },
            holders: [
              { side: "left", site: "leftHalf", along: apart, start: "taken", end: "laid" },
              { side: "right", site: "rightHalf", along: -apart, start: "taken", end: "laid" },
            ],
            path: [
              { time: "taken", pose: rest }, { time: "turned", pose: above },
              ...strokes.flatMap((i) => [{ time: `tap${i}`, pose: edge }, { time: `tap${i}Up`, pose: above }]),
              { time: "laid", pose: rest },
            ],
          }),
          watched(deck, "topCard"),
        ],
      }],
    });
  }

  const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

  function fanned({ cards, holds, at, spread, draw, body, seconds, manner }: IFanCards): IAutoMovieMotionHumanPlay {
    const free: AutoMovieHumanSide = other(holds);
    const thought: string = draw === undefined ? "lowered" : "toCard";
    return workPlay({
      name: DECK, decisive: "fanned", ...(manner === undefined ? {} : { manner }),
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

  /** The eyes stay on the cards. */
  function watched(entity: string, site: string): IAutoMovieMotionHumanOperand<string> {
    return Look.at<string>({ target: { type: "site", entity, site }, recruit: "head", start: "start", end: "end" });
  }

  /** Usual shuffles. The numbers are authored choices. */
  export const SHUFFLES = {
    riffle: {
      cut: 0.07, thumb: { bent: [20, 45, 50], run: [10, 15, 10] }, times: 2,
      seconds: { reach: 0.8, cut: 0.5, riffle: 0.7, push: 0.5, withdraw: 0.7 },
    },
    overhand: { packets: [0.07, 0.05, 0.065, 0.045, 0.07], seconds: { reach: 0.6, packet: 0.22, settle: 0.3, withdraw: 0.6 } },
  } as const satisfies { riffle: Omit<IRiffle, "type" | "deck">; overhand: Omit<IOverhand, "type" | "deck" | "hand" | "at"> };
}
