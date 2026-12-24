import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { handWay } from "../../../internal/work/handWay";
import { handledBeat } from "../../../internal/work/handledBeat";
import { pressedBeat } from "../../../internal/work/pressedBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Getting through a door: a key, a card, a code, a knock or a bell. */
export namespace AutoMovieMotionHumanAccess {
  /** The parameters of {@link unlockKnockAndRing}. */
  export type IAccess = IKeyTurn | ICardTap | ICodeEntry | IKnock | IRing;

  /** Put a key into a lock, turn it and draw it out. */
  export interface IKeyTurn extends ICarried {
    readonly mode: "key";

    readonly key: IAutoMoviePropRef<"bladeTip">;

    /**
     * The mouth of the keyhole, +Y out of the lock. The blade goes in with its edge along
     * +Z, so that it stands upright in a lock whose +X is level.
     */
    readonly lock: IAutoMovieMotionFrameTarget;

    /** Metres of the tip before the lock as the key is aligned and after it is out. */
    readonly gap: number;

    /** Metres the tip goes into the lock. */
    readonly depth: number;

    /** Degrees the key is turned, positive clockwise for the one who holds it. */
    readonly turn: number;

    /** What the turned key moves in the lock; nothing moves when absent. */
    readonly bolt?: {
      /** The prop that has the lock, such as the door. */
      readonly prop: string;

      /** Its joint that turns or slides with the key, such as `deadboltThumbturn`. */
      readonly articulation: string;

      /** Degrees or metres the joint travels as the key turns; it stays there as the key turns back. */
      readonly travel: number;
    };

    /** Seconds to the lock, of the push in and again out, of the turn and again back, on the turned key and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "push" | "turn" | "hold" | "withdraw", number>>;
  }

  /** Hold a card, a fob or a telephone to a reader. */
  export interface ICardTap extends ICarried {
    readonly mode: "cardTap";

    readonly card: string;

    /** The place of it that meets the reader, +Y out of it. */
    readonly face: string;

    /** The reader, +Y out of it. */
    readonly reader: IAutoMovieMotionFrameTarget;

    /** Metres of the face before the reader as it is lined up and as it leaves. */
    readonly gap: number;

    /** Seconds to the reader, onto it and again off, on it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "touch" | "dwell" | "withdraw", number>>;
  }

  /** Type a code on a wall keypad. */
  export interface ICodeEntry
    extends
      IAccessShared,
      Omit<pressedBeat.IPressed, "name" | "prop" | "hand" | "keys"> {
    readonly mode: "keypad";

    readonly keypad: IAutoMoviePropRef<`keys${number}` | "enterKey">;

    /** The digits in order, at least one. */
    readonly code: string;

    /** Whether the enter key follows the digits; it does not when absent. */
    readonly enter?: true;
  }

  /** Knock on a door with the knuckles. */
  export interface IKnock extends IAccessShared {
    readonly mode: "knock";

    /** Where the knuckles strike, +Y out of the door. */
    readonly panel: IAutoMovieMotionFrameTarget;

    /** Metres of the knuckles before the door between the raps. */
    readonly gap: number;

    /**
     * Raps.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly raps: number;

    /** Seconds to the door, of one rap there and back, and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "rap" | "withdraw", number>>;
  }

  /** Press the button of a doorbell. */
  export interface IRing extends IAccessShared {
    readonly mode: "doorbell";

    readonly bell: IAutoMoviePropRef<"button">;

    readonly digit: pressedBeat.IPressed["digit"];

    /**
     * Metres the button goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /** Seconds to the button, on it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "press" | "withdraw", number>>;
  }

  /**
   * Unlock a door with a key, a card or a code, knock on it, or ring its bell.
   *
   * A key passes `aligned`, `inserted`, `turned`, `returned` and `drawn`. A card is held to
   * the reader from `tapped` to `tappedLeft`. A code goes down key by key at `key1` and up
   * at `key1Up` and so on, and a bell at `bell1` and `bell1Up`. The knuckles are at the door
   * at `knocking`, strike it at `rap1` and on, and leave at `knocked`.
   *
   * @param props The mode, the things and the paces.
   * @returns The play. A key and a card stay in the hand, and the turned key moves the `bolt` that is named.
   */
  export function unlockKnockAndRing(
    props: IAccess,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "key":
        return keyed(props);
      case "cardTap":
        return tapped(props);
      case "keypad": {
        const { keypad, code, enter } = props;
        return pressed(props, "key", {
          ...props,
          name: "key",
          prop: keypad,
          keys: [
            ...[...code].map((digit) => `keys${digit}`),
            ...(enter === undefined ? [] : ["enterKey"]),
          ],
        });
      }
      case "knock":
        return knocked(props);
      case "doorbell": {
        const { bell, hand, digit, travel, pace } = props;
        return pressed(props, "bell", {
          name: "bell", prop: bell, hand, digit, keys: ["button"], travel,
          // One press has no next one, so the way between two keys is never used.
          reach: pace.approach, dwell: pace.press, gap: pace.press, withdraw: pace.withdraw,
        });
      }
    }
  }

  interface IAccessShared extends IAutoMovieMotionHumanTemplateParams {
    readonly hand: AutoMovieHumanSide;

    /** The trunk, the head, the face and the eyes meanwhile; still when absent. */
    readonly body?: besides.IBody;
  }

  /** A thing that is in the hand as the act opens, or that the hand takes first. */
  interface ICarried extends IAccessShared {
    /** How the hand takes it; it is in the hand already when absent. */
    readonly taken?: Omit<handledBeat.ITaken, "type">;
  }

  const NAME = "unlockKnockAndRing";

  function keyed(props: IKeyTurn): IAutoMovieMotionHumanPlay {
    const { key, lock, gap, depth, turn, bolt, pace } = props;
    /** The tip on the axis of the lock, looking into it. */
    const tip = (
      name: string,
      seconds: number,
      out: number,
      yaw: number,
      hold?: number,
    ): handledBeat.IStop => ({
      name,
      seconds,
      ...(hold === undefined ? {} : { hold }),
      move: {
        type: "at",
        site: "bladeTip",
        target: {
          type: "proportional",
          of: lock,
          y: { metres: out },
          facing: { y: { x: 0, y: -1, z: 0 }, z: { x: -1, y: 0, z: 0 } },
          yaw,
        },
      },
    });
    return carried(
      props,
      "key",
      key,
      "turned",
      [
        tip("aligned", pace.approach, gap, 0),
        tip("inserted", pace.push, -depth, 0),
        tip("turned", pace.turn, -depth, turn, pace.hold),
        tip("returned", pace.turn, -depth, 0),
        tip("drawn", pace.push, gap, 0),
      ],
      "aligned",
      "drawn",
      bolt === undefined
        ? []
        : [
            AutoMovieMotionHumanMechanism.drive<string>({
              prop: bolt.prop,
              articulation: bolt.articulation,
              keys: [
                { time: "inserted", travel: 0, stop: true },
                { time: "turned", travel: bolt.travel, stop: true },
              ],
            }),
          ],
    );
  }

  function tapped(props: ICardTap): IAutoMovieMotionHumanPlay {
    const { card, face, reader, gap, pace } = props;
    const before: IAutoMovieMotionFrameTargetProportional = {
      type: "proportional",
      of: reader,
      y: { metres: gap },
    };
    const at = (target: IAutoMovieMotionFrameTarget): handledBeat.IAt => ({
      type: "at",
      site: face,
      target,
      align: "contact",
    });
    return carried(
      props,
      "card",
      card,
      "tapped",
      [
        { name: "lined", seconds: pace.approach, move: at(before) },
        {
          name: "tapped",
          seconds: pace.touch,
          hold: pace.dwell,
          move: at(reader),
        },
        { name: "lifted", seconds: pace.touch, move: at(before) },
      ],
      "lined",
      "lifted",
    );
  }

  /** One thing through its stops, still in the hand at the end, and what it works meanwhile. */
  function carried(
    { hand, taken, body, pace, manner }: IKeyTurn | ICardTap, name: string, prop: string, decisive: string,
    stops: readonly handledBeat.IStop[], reached: string, leave: string,
    works: readonly IAutoMovieMotionHumanOperand<string>[] = [],
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name: NAME,
      decisive,
      ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat(
          {
            name,
            prop,
            hand,
            start: taken === undefined
              ? { type: "held" }
              : { type: "taken", ...taken },
            stops,
            back: pace.withdraw,
          },
          "start",
          "end",
        ),
        {
          phases: [],
          operations: [...works, ...besides({ ...body, reached, leave })],
        },
      ],
    });
  }

  /** Keys that go down in order under one finger. */
  function pressed(
    { body, manner }: IAccessShared,
    name: string,
    beat: pressedBeat.IPressed,
  ): IAutoMovieMotionHumanPlay {
    const first: string = `${name}1`;
    return workPlay({
      name: NAME,
      decisive: first,
      ...(manner === undefined ? {} : { manner }),
      beats: [
        pressedBeat(beat, "start", "end"),
        {
          phases: [],
          operations: besides({
            ...body,
            reached: first,
            leave: `${name}${beat.keys.length}Up`,
          }),
        },
      ],
    });
  }

  function knocked(
    { hand, panel, gap, raps, body, pace, manner }: IKnock,
  ): IAutoMovieMotionHumanPlay {
    const off: IAutoMovieMotionFrameTargetProportional = {
      type: "proportional",
      of: panel,
      y: { metres: gap },
    };
    const knuckles = (target: IAutoMovieMotionFrameTarget) =>
      ({
        effector: { type: "hand", side: hand, surface: "fist" },
        target,
        align: "contact",
      }) as const;
    return workPlay({
      name: NAME,
      decisive: "rap1",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            handWay({
              name: "start",
              side: hand,
              to: off,
              surface: "fist",
              seconds: pace.approach,
            }),
            {
              name: "knocking",
              length: {
                type: "paced",
                amount: raps,
                pace: { amount: 1, seconds: pace.rap },
              },
              fixed: true,
            },
            { name: "knocked", length: pace.withdraw },
          ],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              start: "start",
              back: "end",
              shape: "fist",
              stages: [
                { type: "goal", start: "knocking", goal: knuckles(off) },
                {
                  type: "stroke",
                  start: "knocking",
                  end: "knocked",
                  count: raps,
                  events: "rap",
                  stroke: {
                    type: "between",
                    from: knuckles(off),
                    to: knuckles(panel),
                  },
                },
              ],
            }),
            ...besides({ ...body, reached: "knocking", leave: "knocked" }),
          ],
        },
      ],
    });
  }
}
