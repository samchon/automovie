import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { handPlace } from "../../../internal/gesture/handPlace";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { pourStops } from "../../../internal/work/pourStops";
import { pressedBeat } from "../../../internal/work/pressedBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/**
 * Wait on customers at a till, a table and a bar.
 *
 * Each act names the props, their sites and the places they go to. The performer stands
 * within reach as the act opens, except for {@link serveTrayAndTable}, which walks up.
 * Chain two acts for a longer service, and lay looks or a greeting over them.
 *
 * @example
 *   A customer pays and types the code.
 *   ```ts
 *   chain.play({ id: "card", ...AutoMovieMotionHumanService.paymentAndReceiptExchange(chip) })
 *     .play({ id: "code", ...AutoMovieMotionHumanService.paymentAndReceiptExchange(pin) });
 *   ```
 */
export namespace AutoMovieMotionHumanService {
  /** The parameters of {@link scanAndBagCheckout}. */
  export type IScan = IFlatbedScan | IHandheldScan;

  /** Draw items over a glass in the counter and pass them to the other hand, which bags them. */
  export interface IFlatbedScan extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "flatbed";

    /** The hand that takes the items. The other one bags them. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The items in their order.
     *
     * @minItems 1
     */
    readonly items: readonly IScannedItem[];
  }

  /**
   * One item: taken at `<name>Taken`, over the glass from `<name>Scanned` to
   * `<name>Swept`, in the other hand at `<name>Passed` and let go in the bag at
   * `<name>Placed`.
   */
  export interface IScannedItem {
    /** The stem of the published instants. */
    readonly name: string;

    readonly prop: string;

    /** The site it is taken by. */
    readonly grip: string;

    /** Another site, by which the other hand takes it over. */
    readonly pass: string;

    /** The site of its barcode, +Y out of it. */
    readonly code: string;

    /**
     * Where the barcode comes over the glass and where it leaves it, +Y the way the
     * barcode looks. A different turn of the two is the roll of the wrist.
     */
    readonly sweep: { readonly from: IAutoMovieMotionFrameTarget; readonly to: IAutoMovieMotionFrameTarget };

    /** Where the barcode is as the hands meet on the item. */
    readonly meet: IAutoMovieMotionFrameTarget;

    /** Where the item ends, such as the inside of a bag. */
    readonly bag: IAutoMovieMotionHumanCustody.IDestination;

    /** Metres of the straight way down into the bag. */
    readonly drop: number;

    readonly seconds: IScannedSeconds;
  }

  /** The seconds of an item. */
  export interface IScannedSeconds {
    /**
     * To the item; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * From where it lay to the glass, to where the hands meet, and to the bag.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Over the glass.
     *
     * @exclusiveMinimum 0
     */
    readonly sweep: number;

    /**
     * From one hand to the other.
     *
     * @exclusiveMinimum 0
     */
    readonly pass: number;

    /**
     * Until the hand is out of the bag.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Aim a pistol scanner at items and squeeze its trigger, then put it back. */
  export interface IHandheldScan extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "handheld";

    readonly hand: AutoMovieHumanSide;

    readonly scanner: IAutoMoviePropRef<"grip" | "triggerPad" | "scanWindow">;

    /**
     * Where the window is for each item, +Y the way it looks. The trigger is down from
     * `<name>Scanned` to `<name>Eased`.
     *
     * @minItems 1
     */
    readonly aims: readonly { readonly name: string; readonly window: IAutoMovieMotionFrameTarget }[];

    /** Where the scanner belongs. */
    readonly dock: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the scanner; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds from place to place.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds of the squeeze, and again of the release.
     *
     * @exclusiveMinimum 0
     */
    readonly squeeze: number;

    /**
     * Seconds the trigger stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Scan purchases, over a glass in the counter or with a pistol scanner.
   *
   * The clock is the one that {@link IScannedItem} or {@link IHandheldScan} describes. The
   * pistol scanner is taken at `scannerTaken` and let go at `scannerPlaced`.
   *
   * @param props The items or the scanner, and the paces.
   * @returns The play.
   */
  export function scanAndBagCheckout(props: IScan): IAutoMovieMotionHumanPlay {
    return worked(
      "scanAndBagCheckout",
      props,
      props.type === "flatbed" ? flatbed(props) : handheld(props),
    );
  }

  /** The parameters of {@link paymentAndReceiptExchange}. */
  export type IPayment = ITapCard | IInsertCard | ISwipeCard | IPinEntry | ITearReceipt;

  /** What an act with a card at a terminal states. */
  export interface ICardAct extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that holds the card by its end as the action is entered. */
    readonly hand: AutoMovieHumanSide;

    /** The terminal, which stands or is held out toward the payer. */
    readonly terminal: IAutoMoviePropRef<"tapZone" | "chipSlot" | "swipeSlot">;

    /** The card. */
    readonly card: IAutoMoviePropRef<"tapFace" | "chipEnd" | "magstripe">;

    /**
     * Seconds to the terminal.
     *
     * @exclusiveMinimum 0
     */
    readonly extend: number;

    /**
     * Seconds the arm goes back with the card.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Hold the card over the reader. It is there from `tapped`. */
  export interface ITapCard extends ICardAct {
    readonly type: "tap";

    /** Metres of the card above the reader. */
    readonly gap: number;

    /**
     * Seconds it is held there.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;
  }

  /** Push the chip into the slot, at `chipIn`, and take it out, at `chipOut`. */
  export interface IInsertCard extends ICardAct {
    readonly type: "chipInsert";

    /** Metres before the slot where the card is turned to it. */
    readonly ahead: number;

    /** Metres it goes in. */
    readonly depth: number;

    /**
     * Seconds in, and again out.
     *
     * @exclusiveMinimum 0
     */
    readonly slide: number;

    /**
     * Seconds it stays in.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;
  }

  /** Draw the stripe through the slot from `swipeStart` to `swiped`. */
  export interface ISwipeCard extends ICardAct {
    readonly type: "swipe";

    /** Where the middle of the stripe goes in and comes out, metres along the slot. */
    readonly along: { readonly from: number; readonly to: number };

    /**
     * Seconds of the stroke.
     *
     * @exclusiveMinimum 0
     */
    readonly stroke: number;
  }

  /** Type a code with one finger, the other hand over the keys. */
  export interface IPinEntry
    extends
      IAutoMovieMotionHumanTemplateParams,
      Omit<pressedBeat.IPressed, "name" | "prop" | "keys"> {
    readonly type: "pinEntry";

    readonly terminal: string;

    /**
     * The digits, whose keys are `pin0` to `pin9` with `pinEnter` after them, or the joints of
     * the terminal's keys in their order.
     */
    readonly code: string | readonly string[];

    /** Where the other palm hides the keys, +Y out of the palm; it stays down when absent. */
    readonly shield?: IAutoMovieMotionFrameTarget;
  }

  /**
   * Tear a printed receipt off and hold it out.
   *
   * @todo Waits for a change of matter that parts one thing into two. Then the strip hangs on
   *   its roll until `torn`; now it is a loose sheet in the slot from the start.
   */
  export interface ITearReceipt extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "tearReceipt";

    readonly hand: AutoMovieHumanSide;

    /** The printed strip, in the slot of the printer. */
    readonly receipt: IAutoMoviePropRef<"grip">;

    /** Where its grip is once it has been drawn against the bar. */
    readonly torn: IAutoMovieMotionFrameTarget;

    /** Where its grip is held out to the customer. */
    readonly offer: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to the strip; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of the tear.
     *
     * @exclusiveMinimum 0
     */
    readonly tear: number;

    /**
     * Seconds to the customer.
     *
     * @exclusiveMinimum 0
     */
    readonly extend: number;

    /**
     * Seconds it is held out.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;
  }

  /**
   * Pay with a card, type a code, or tear the receipt off for the customer.
   *
   * A key of the code is down from `pin1` to `pin1Up` and so on, and the enter key comes
   * last. The receipt is taken at `receiptTaken`, off at `torn` and held out at `offered`,
   * where `AutoMovieMotionHumanExchange.handOver` can pass it on.
   *
   * @param props What is done, the terminal and the paces.
   * @returns The play. A card and a receipt stay in the hand.
   */
  export function paymentAndReceiptExchange(
    props: IPayment,
  ): IAutoMovieMotionHumanPlay {
    return worked("paymentAndReceiptExchange", props, paid(props));
  }

  /** The parameters of {@link serveTrayAndTable}. */
  export interface IServe extends IAutoMovieMotionHumanTemplateParams {
    /** The tray, which lies on the palm of `hand` as the action is entered. */
    readonly tray: IAutoMoviePropRef<"palm">;

    readonly hand: AutoMovieHumanSide;

    /**
     * Where the site under the level tray is carried: a place stated for `hand`, such as one
     * of {@link CARRY}, or a frame whose +Y looks down.
     */
    readonly carry: ITrayPlace | IAutoMovieMotionFrameTarget;

    /**
     * Seconds to bring it there, within the walk.
     *
     * @exclusiveMinimum 0
     */
    readonly raise: number;

    /** The way to the table. */
    readonly route: IAutoMovieMotionHumanBase.IRoute;

    /**
     * What the other hand moves at the table, in order: a glass from the tray to the
     * table, or a dish back onto the tray.
     *
     * @minItems 1
     */
    readonly moves: readonly IServed[];
  }

  /** One thing taken at `<name>Taken` and set down at `<name>Placed`. */
  export interface IServed {
    /** The stem of the published instants. */
    readonly name: string;

    readonly prop: string;

    /** The site it is taken by. */
    readonly grip: string;

    /** Where it is set down. */
    readonly to: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of its way.
     *
     * @exclusiveMinimum 0
     */
    readonly carry: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** A place of a level tray on a palm. The fingers point along the tray's +Z. */
  export type ITrayPlace = Omit<IHandPlace, "palm">;

  function flatbed({ hand, items }: IFlatbedScan): IActed {
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const beats = items.map((item, i): IWorkBeat => {
      const { name, prop, grip, pass, code, sweep, meet, bag, drop, seconds } = item;
      const from: string = i === 0 ? "start" : `${items[i - 1]!.name}Out`;
      const after: string = i === items.length - 1 ? "end" : `${name}Out`;
      const taken: IWorkBeat = handledBeat(
        {
          name,
          prop,
          hand,
          start: {
            type: "taken",
            grip,
            ...(seconds.reach === undefined ? {} : { reach: seconds.reach }),
          },
          stops: [
            {
              name: `${name}Scanned`,
              seconds: seconds.way,
              move: { type: "at", site: code, target: sweep.from },
            },
            {
              name: `${name}Swept`,
              seconds: seconds.sweep,
              move: { type: "at", site: code, target: sweep.to },
            },
            {
              name: `${name}Offered`,
              seconds: seconds.way,
              hold: seconds.pass,
              move: { type: "at", site: code, target: meet },
            },
          ],
        },
        from,
        `${name}Passed`,
      );
      const bagged: IWorkBeat = handledBeat(
        {
          name,
          prop,
          hand: other,
          start: { type: "held" },
          stops: [],
          place: {
            target: bag,
            seconds: seconds.way,
            setback: drop,
            withdraw: seconds.withdraw,
          },
        },
        `${name}Passed`,
        after,
      );
      return {
        phases: [...taken.phases, ...bagged.phases],
        operations: [
          ...taken.operations,
          AutoMovieMotionHumanCustody.regrip<string>({
            prop,
            side: hand,
            move: {
              type: "pass",
              site: { type: "site", entity: prop, site: pass },
            },
            start: `${name}Offered`,
            end: `${name}Passed`,
          }),
          ...bagged.operations,
        ],
      };
    });
    return { beats, decisive: `${items[0]!.name}Swept` };
  }

  function handheld(props: IHandheldScan): IActed {
    const { hand, scanner, aims, dock, reach, way, squeeze, dwell, withdraw } = props;
    return {
      decisive: `${aims[0]!.name}Scanned`,
      beats: [
        handledBeat(
          {
            name: "scanner",
            prop: scanner,
            hand,
            start: {
              type: "taken",
              grip: "grip",
              ...(reach === undefined ? {} : { reach }),
            },
            stops: aims.map(
              ({ name, window }): handledBeat.IStop => ({
                name,
                seconds: way,
                hold: squeeze,
                move: { type: "at", site: "scanWindow", target: window },
                within: [
                  { name: `${name}Scanned`, length: dwell },
                  { name: `${name}Eased`, length: squeeze },
                ],
              }),
            ),
            place: { target: dock, seconds: way, withdraw },
          },
          "start",
          "end",
        ),
        {
          phases: [],
          operations: aims.map(({ name }) =>
            AutoMovieMotionHumanHand.driveHeld<string>({
              prop: scanner,
              side: hand,
              by: { digit: "index", site: "triggerPad" },
              start: name,
              time: `${name}Scanned`,
              holdEnd: `${name}Eased`,
              end: `${name}Left`,
            }),
          ),
        },
      ],
    };
  }

  function paid(props: IPayment): IActed {
    switch (props.type) {
      case "tap":
        return carded(props, "tapped", [
          {
            name: "tapped",
            seconds: props.extend,
            hold: props.dwell,
            move: {
              type: "at",
              site: "tapFace",
              target: over(props.terminal, "tapZone", 0, props.gap),
            },
          },
        ]);
      case "chipInsert": {
        const slot = (y: number): handledBeat.IAt =>
          ({
            type: "at",
            site: "chipEnd",
            target: over(props.terminal, "chipSlot", 0, y),
            align: "contact",
          });
        return carded(props, "chipIn", [
          { name: "chipAhead", seconds: props.extend, move: slot(props.ahead) },
          {
            name: "chipIn",
            seconds: props.slide,
            hold: props.dwell,
            move: slot(-props.depth),
          },
          { name: "chipOut", seconds: props.slide, move: slot(props.ahead) },
        ]);
      }
      case "swipe": {
        const slot = (x: number): handledBeat.IAt =>
          ({
            type: "at",
            site: "magstripe",
            target: over(props.terminal, "swipeSlot", x, 0),
            align: "contact",
          });
        return carded(props, "swiped", [
          {
            name: "swipeStart",
            seconds: props.extend,
            move: slot(props.along.from),
          },
          { name: "swiped", seconds: props.stroke, move: slot(props.along.to) },
        ]);
      }
      case "pinEntry": {
        const { terminal, code, shield, hand } = props;
        const keys: readonly string[] = typeof code === "string"
          ? [...[...code].map((digit) => `pin${digit}`), "pinEnter"]
          : code;
        return {
          decisive: "pin1",
          beats: [
            pressedBeat({ ...props, name: "pin", prop: terminal, keys }, "start", "end"),
            ...(shield === undefined ? [] : [{
              phases: [],
              operations: [AutoMovieMotionHumanReach.arm<string>({
                side: AutoMovieMotionHumanSide.other(hand), start: "start", back: "end", shape: "flat",
                stages: [{
                  type: "goal", start: "pin1", end: `pin${keys.length}Up`,
                  goal: { effector: { type: "hand", side: AutoMovieMotionHumanSide.other(hand), surface: "palm" }, target: shield, align: "frame" },
                }],
              })],
            }]),
          ],
        };
      }
      case "tearReceipt": {
        const { hand, receipt, torn, offer, reach, tear, extend, hold } = props;
        return {
          decisive: "offered",
          beats: [
            handledBeat(
              {
                name: "receipt",
                prop: receipt,
                hand,
                start: {
                  type: "taken",
                  grip: "grip",
                  ...(reach === undefined ? {} : { reach }),
                },
                stops: [
                  {
                    name: "torn",
                    seconds: tear,
                    move: { type: "at", site: "grip", target: torn },
                  },
                  {
                    name: "offered",
                    seconds: extend,
                    hold,
                    move: { type: "at", site: "grip", target: offer },
                  },
                ],
              },
              "start",
              "end",
            ),
          ],
        };
      }
    }
  }

  function carded(
    { card, hand, withdraw }: ICardAct,
    decisive: string,
    stops: readonly handledBeat.IStop[],
  ): IActed {
    return {
      decisive,
      beats: [
        handledBeat(
          {
            name: "card",
            prop: card,
            hand,
            start: { type: "held" },
            stops,
            back: withdraw,
          },
          "start",
          "end",
        ),
      ],
    };
  }

  /** A place on a site, along its +X and out of it. */
  function over(
    entity: string,
    site: string,
    x: number,
    y: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of: { type: "site", entity, site },
      transform: {
        position: { x, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }

  /**
   * A tray beside the shoulder of the hand under it, or low before the body on its side. The
   * shares are authored choices.
   */
  export const CARRY = {
    high: {
      from: { side: "shoulder" },
      out: 0.6,
      up: 0.2,
      ahead: 0.45,
      fingers: { x: 0, y: 0, z: 1 },
    },
    low: {
      from: { region: "abdomen" },
      out: 1.25,
      up: 0.2,
      ahead: 0.75,
      fingers: { x: 0, y: 0, z: 1 },
    },
  } as const satisfies Record<string, ITrayPlace>;

  /**
   * Walk up with a tray level on one palm and serve from it with the other hand.
   *
   * It publishes `raised` as the tray is at its place, `arrived` and the instants of the
   * moves. The tray stays level and on its place to the end.
   *
   * @param props The tray, the way and the moves.
   * @returns The play. The tray is still on the palm at its end.
   */
  export function serveTrayAndTable(props: IServe): IAutoMovieMotionHumanPlay {
    const { tray, hand, carry, raise, route, moves } = props;
    const base = AutoMovieMotionHumanBase.travel<string>({
      ...route,
      start: "start",
      end: "arrived",
    });
    const last: number = moves.length - 1;
    // The site under a tray looks down on the palm.
    const place: IAutoMovieMotionFrameTarget = "type" in carry
      ? carry
      : handPlace(hand, { ...carry, palm: { x: 0, y: -1, z: 0 } });
    return worked("serveTrayAndTable", props, {
      decisive: `${moves[0]!.name}Placed`, base,
      beats: [
        {
          phases: [
            { name: "start", length: raise, event: false },
            { name: "raised", length: {
              type: "split", of: { type: "operation", operation: { type: "input", name: "support" } }, lead: raise, take: "rest",
            } },
          ],
          operations: [
            AutoMovieMotionHumanCustody.prepareCarry<string>({ prop: tray, sides: [hand], orientation: "upright", start: "start", end: "end" }),
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              stages: [{ type: "goal", start: "raised", goal: { effector: { type: "held", prop: tray, site: "palm" }, target: place, align: "frame" } }],
            }),
          ],
        },
        ...moves.map((
          { name, prop, grip, to, reach, carry: seconds, withdraw },
          i,
        ) => handledBeat({
          name, prop, hand: AutoMovieMotionHumanSide.other(hand), start: { type: "taken", grip, ...(reach === undefined ? {} : { reach }) }, stops: [],
          place: { target: to, seconds, withdraw },
        }, i === 0 ? "arrived" : `${moves[i - 1]!.name}Out`, i === last ? "end" : `${name}Out`)),
      ],
    });
  }

  /** The parameters of {@link baristaAndBartend}. */
  export type IBar = ICocktailShake | ITampLock | ISteamPour;

  /** Shake a drink with both hands, take the cap off and pour through the strainer. */
  export interface ICocktailShake extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "cocktailShake";

    /** The hand round the tin. The other one keeps the cap on. */
    readonly hand: AutoMovieHumanSide;

    readonly shaker: IAutoMoviePropRef<"tinGrip" | "pourMouth">;

    /** The cap, on the shaker. */
    readonly cap: IAutoMoviePropRef<"grip">;

    readonly shake: IShake;

    /** Where the cap is laid. */
    readonly capRest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to crack the cap off, and again to lay it down.
     *
     * @exclusiveMinimum 0
     */
    readonly uncap: number;

    /** Into the glass. */
    readonly pour: Omit<pourStops.IPour, "name" | "prop" | "lip">;

    /** Where the shaker is set down. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the shaker; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of the shaker's ways up and down.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds until both hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** How a shaker goes to and fro. */
  export interface IShake extends Pick<
    IAutoMovieMotionHumanReachCourseStage,
    "of" | "axes" | "forward" | "up"
  > {
    /**
     * Metres of the grip from its middle to either end of the stroke, along the axes of
     * the place.
     */
    readonly stroke: { readonly x: number; readonly y: number; readonly z: number };

    /**
     * How often it goes to and fro.
     *
     * @minimum 1
     */
    readonly cycles: number;

    /**
     * Seconds of all of them.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** Press the coffee down and lock the filter holder into the machine. */
  export interface ITampLock extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "baristaTampLock";

    readonly machine: string;

    /** The joint that lets the tamper down and the site it is held by; `tamperLift` and `tamper` when absent. */
    readonly tamper?: Pick<drivenBeat.IDriven, "articulation" | "handle">;

    /** The joint that turns the filter holder, locked at its own zero, and its handle; `portafilter` and `portafilterGrip` when absent. */
    readonly holder?: Pick<drivenBeat.IDriven, "articulation" | "handle">;

    /** The hand on the tamper. */
    readonly tampHand: AutoMovieHumanSide;

    /** The hand on the filter holder. */
    readonly lockHand: AutoMovieHumanSide;

    /** Metres the tamper is lifted before it comes down. */
    readonly lift: number;

    /**
     * Seconds up, and again down.
     *
     * @exclusiveMinimum 0
     */
    readonly stroke: number;

    /**
     * Seconds it is pressed.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds of the twist from where the filter holder stands into its lock.
     *
     * @exclusiveMinimum 0
     */
    readonly turn: number;

    /**
     * Seconds to each handle; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds each hand takes back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Froth milk under the wand, swirl it and pour it into a cup. */
  export interface ISteamPour extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "baristaSteamPour";

    readonly hand: AutoMovieHumanSide;

    readonly pitcher: IAutoMoviePropRef<"handle" | "mouth" | "lip">;

    /** Where the pitcher's mouth is under the wand. */
    readonly wand: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of steam.
     *
     * @exclusiveMinimum 0
     */
    readonly steam: number;

    /** The circles that swirl the milk, of its mouth about a place. */
    readonly swirl: {
      readonly about: IAutoMovieMotionFrameTarget;
      readonly radius: number;
      readonly turns: number;
      readonly seconds: number;
    };

    /** Into the cup. */
    readonly pour: Omit<pourStops.IPour, "name" | "prop" | "lip">;

    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the pitcher; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of its ways to the wand, to the swirl and back down.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Make a drink behind a bar.
   *
   * A shake publishes `shakerTaken`, `shaking`, `steadied`, `capOff`, `capLaid`,
   * `drinkOver`, `drinkPoured`, `drinkRighted` and `shakerPlaced`. A tamp publishes
   * `tamperHeld`, `tamperUp`, `tamped`, `lockHeld` and `locked`. A steamed pour publishes
   * `pitcherTaken`, `steaming`, `swirling`, `milkOver`, `milkPoured`, `milkRighted` and
   * `pitcherPlaced`.
   *
   * @param props What is made, the props and the paces.
   * @returns The play.
   */
  export function baristaAndBartend(props: IBar): IAutoMovieMotionHumanPlay {
    switch (props.type) {
      case "cocktailShake":
        return worked("baristaAndBartend", props, shaken(props));
      case "baristaTampLock":
        return worked("baristaAndBartend", props, tamped(props));
      case "baristaSteamPour":
        return worked("baristaAndBartend", props, steamed(props));
    }
  }

  function shaken(props: ICocktailShake): IActed {
    const { hand, shaker, cap, shake, capRest, uncap, pour, rest, reach, way, withdraw } = props;
    const { of, axes, forward, up, stroke, cycles, seconds } = shake;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const cover: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: cap,
      site: "grip",
    };
    const swing = (
      amplitude: number,
    ): IAutoMovieMotionHumanReachCourseStage.ICurve =>
      ({ from: 0, waves: [{ amplitude, turns: cycles }] });
    const course = {
      type: "course",
      site: "tinGrip",
      of,
      ...(axes === undefined ? {} : { axes }),
      unit: { metres: 1 },
      forward,
      up,
    } as const;
    return {
      decisive: "shaking",
      beats: [
        handledBeat({
          name: "shaker", prop: shaker, hand, start: { type: "taken", grip: "tinGrip", ...(reach === undefined ? {} : { reach }) },
          stops: [
            {
              name: "shaking", seconds: way, hold: seconds,
              move: { ...course, place: { x: swing(stroke.x), y: swing(stroke.y), z: swing(stroke.z) } },
            },
            {
              name: "steadied", seconds: uncap, hold: uncap, move: { ...course, place: { x: 0, y: 0, z: 0 } },
              within: [{ name: "capOff", length: uncap }, { name: "capLaid", length: withdraw }],
            },
            ...pourStops({ ...pour, name: "drink", prop: shaker, lip: "pourMouth" }),
          ],
          place: { target: rest, seconds: way, withdraw },
        }, "start", "end"),
        {
          phases: [],
          operations: [
            // It goes with the shaker while the cap is on, then takes the cap away.
            AutoMovieMotionHumanGrip.on<string>({
              target: cover, side: other, start: "start", time: "shakerTaken", release: "shakingLeft", take: false,
            }),
            AutoMovieMotionHumanGrip.on<string>({
              target: cover, side: other, start: "shakingLeft", time: "steadied", release: "capLaid", back: "steadiedLeft",
              place: { target: capRest },
            }),
          ],
        },
      ],
    };
  }

  function tamped(props: ITampLock): IActed {
    const {
      machine, tamper = {
        articulation: "tamperLift",
        handle: "tamper",
      }, holder = {
        articulation: "portafilter",
        handle: "portafilterGrip",
      },
      tampHand, lockHand, lift, stroke, press, turn, reach, withdraw,
    } = props;
    const shared = {
      prop: machine,
      settle: press,
      withdraw,
      ...(reach === undefined ? {} : { reach }),
    };
    return {
      decisive: "locked",
      beats: [
        drivenBeat(
          {
            ...shared,
            name: "tamper",
            articulation: tamper.articulation,
            handle: tamper.handle,
            hand: tampHand,
            travels: [
              { name: "tamperUp", travel: lift, seconds: stroke },
              { name: "tamped", travel: 0, seconds: stroke, hold: press },
            ],
          },
          "start",
          "tamperOut",
        ),
        drivenBeat(
          {
            ...shared,
            name: "lock",
            articulation: holder.articulation,
            handle: holder.handle,
            hand: lockHand,
            travels: [{ name: "locked", travel: "rest", seconds: turn }],
          },
          "tamperOut",
          "end",
        ),
      ],
    };
  }

  function steamed(props: ISteamPour): IActed {
    const { hand, pitcher, wand, steam, swirl, pour, rest, reach, way, withdraw } = props;
    const { about, radius, turns, seconds } = swirl;
    const round = (
      phase: number,
    ): IAutoMovieMotionHumanReachCourseStage.ICurve =>
      ({ from: 0, waves: [{ amplitude: radius, turns, phase }] });
    return {
      decisive: "milkPoured",
      beats: [
        handledBeat(
          {
            name: "pitcher",
            prop: pitcher,
            hand,
            start: {
              type: "taken",
              grip: "handle",
              ...(reach === undefined ? {} : { reach }),
            },
            stops: [
              {
                name: "steaming",
                seconds: way,
                hold: steam,
                move: { type: "at", site: "mouth", target: wand },
              },
              {
                name: "swirling",
                seconds: way,
                hold: seconds,
                move: {
                  type: "course",
                  site: "mouth",
                  of: about,
                  unit: { metres: 1 },
                  place: { x: round(0), y: 0, z: round(90) },
                  forward: { x: 0, y: 0, z: 1 },
                  up: { x: 0, y: 1, z: 0 },
                },
              },
              ...pourStops({ ...pour, name: "milk", prop: pitcher, lip: "lip" }),
            ],
            place: { target: rest, seconds: way, withdraw },
          },
          "start",
          "end",
        ),
      ],
    };
  }

  /** The beats of an act, the instant it is about and what carries the body. */
  type IActed = Pick<workPlay.IProps, "beats" | "decisive" | "base">;

  function worked(
    name: string,
    { manner }: IAutoMovieMotionHumanTemplateParams,
    acted: IActed,
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name,
      ...acted,
      ...(manner === undefined ? {} : { manner }),
    });
  }
}
