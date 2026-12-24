import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comesLast } from "../../../internal/statement/comesLast";
import { standing } from "../../../internal/statement/standing";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { IAutoMovieMotionWay } from "../../../primitives/act/IAutoMovieMotionWay";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

/** Fine work of small members on small places and light things. */
export namespace AutoMovieMotionFingerActs {
  /** Taps on a screen or a pad of keys. */
  export interface IText extends Omit<
    AutoMovieMotionHandling.IPlay,
    "supports"
  > {
    /**
     * Frames that are brought somewhere before the first tap and stay there while the taps
     * last: the thing that is tapped, where another end holds it, or the wrist of the end
     * that taps, stated in the axes of the thing.
     */
    readonly places: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** Where each end goes behind the last tap. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /**
   * Tap places on a thing that may itself be held and moved.
   *
   * @returns The act with the moments `begin`, `typed`, at which the last tap is over, and
   *   `end`.
   */
  export function text(props: IText): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ voices, stance, places, returns }) => ({
      moments: [
        after("typed", at("way/taps/end"), 0),
        returns.length === 0
          ? after("end", at("typed"), 0)
          : comesLast(
              "end",
              returns.map(
                (_: AutoMovieMotionReach.IThrough.IPlace, index: number) =>
                  at(`way/returns${index}/arrival`),
              ),
            ),
      ],
      way: [
        AutoMovieMotionHandling.play({
          id: "taps",
          location,
          from: at("begin"),
          voices,
          supports: [],
          stance,
        }),
        ...places.map((
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ): StatementDraft => brought(`places${index}`, location, at("begin"), place, at("taps/end"))),
        ...returns.map((
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ): StatementDraft => brought(`returns${index}`, location, at("taps/end"), place)),
      ],
    }));
  }

  /** A leaf that turns about a hinge. */
  export interface ITurnPage extends IAutoMovieMotionStart {
    /** The holder `a` and the edge `b` of the leaf. */
    readonly grip: IAutoMovieMotionJoin;

    /** The hinge of the leaf. */
    readonly hinge: IAutoMovieCoordinateReference;

    /** Its value when the leaf is turned, degrees. */
    readonly angle: IAutoMovieStagingNumber;

    /** When the edge is held, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the leaf is turned, counted from then. */
    readonly turns: AutoMovieMotionWhen;

    /** How time runs while it turns. */
    readonly pace: AutoMovieMotionContact.IDrive["pace"];

    /** How the body stands when it holds the edge. */
    readonly stance: IAutoMovieMotionStance;

    /** Where the holder goes then. `null`, further statements or nobody say it. */
    readonly returns: AutoMovieMotionReach.IThrough.IPlace | null;
  }

  /**
   * Take a leaf by its edge, turn it and let it go: a page, a flap, a card on a ring.
   *
   * @returns The act with the moments `begin`, `held`, `turned` and `end`.
   */
  export function turnPage(props: ITurnPage): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ grip, hinge, angle, arrives, turns, pace, stance, returns }) => ({
        moments: [
          after("held", at("way/turns/contact"), 0),
          after("turned", at("way/turns/end"), 0),
          after(
            "end",
            returns === null ? at("turned") : at("way/returns/arrival"),
            0,
          ),
        ],
        lasting: borne(stance, at("end")),
        way: [
          AutoMovieMotionContact.drive({
            ...grip,
            id: "turns",
            location,
            from: at("begin"),
            arrives,
            lasts: 0,
            stance: standing(stance),
            coordinate: hinge,
            values: [{ value: angle, when: turns }],
            pace,
          }),
          ...(returns === null ? [] : [brought("returns", location, at("turns/end"), returns)]),
        ],
      }),
    );
  }

  /**
   * Lay a held card on its mark, let it go and come back.
   *
   * It is {@link AutoMovieMotionHandling.putDown} for one flat piece.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`.
   */
  export function dealCard(
    props: AutoMovieMotionHandling.IPutDown,
  ): IAutoMovieStagingGroup {
    return AutoMovieMotionHandling.putDown(props);
  }

  /** Pieces that are laid down one after another. */
  export interface ICountMoney extends IAutoMovieMotionStart {
    /**
     * The pieces in order. Each one begins when the one before has been let go and its holder
     * has come back.
     *
     * @minItems 1
     */
    readonly pieces: readonly [ICountMoney.IPiece, ...ICountMoney.IPiece[]];
  }
  export namespace ICountMoney {
    /** One note, coin or chip. */
    export interface IPiece extends Omit<
      AutoMovieMotionHandling.IPutDown,
      keyof IAutoMovieMotionStart
    > {}
  }

  /**
   * Lay pieces down one by one, so that each can be counted when it is let go.
   *
   * @returns The act with the moments `begin` and `end`, and `counted0` and so on for each
   *   piece.
   */
  export function countMoney(props: ICountMoney): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ pieces }) => ({
      moments: [
        ...pieces.map((_: ICountMoney.IPiece, index: number): StatementDraft => after(`counted${index}`, at(`way/piece${index}/leaves`), 0)),
        after("end", at(`way/piece${pieces.length - 1}/end`), 0),
      ],
      way: pieces.map(
        (piece: ICountMoney.IPiece, index: number): StatementDraft =>
          AutoMovieMotionHandling.putDown({
            ...piece,
            id: `piece${index}`,
            location,
            from: index === 0 ? at("begin") : at(`piece${index - 1}/end`),
          }),
      ),
    }));
  }

  /** The thing goes to another place of its holder, such as from the tips of the digits into the palm. */
  export interface IChanges {
    /** The variant. */
    readonly type: "changes";

    /** The grip that it has now. `null`, a statement of the author holds it, at least until `leaves`. */
    readonly from: IAutoMovieMotionJoin | null;

    /** The grip that it gets. */
    readonly to: IAutoMovieMotionJoin;

    /** How long both hold it. Seconds hold exactly. */
    readonly overlap: AutoMovieMotionWhen;

    /** How long the new grip holds it. `null`, to the end of the staging. */
    readonly holds: AutoMovieMotionWhen | null;

    /** Where the members stand that close behind it, counted from `contact`. `null`, nobody states it. */
    readonly closes: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;
  }

  /** The thing turns or slides within the grip that it has. */
  export interface ISlides {
    /** The variant. */
    readonly type: "slides";

    /** The grip from the begin to the end of the move. */
    readonly grip: Omit<IAutoMovieMotionJoin, "hold">;

    /** What stays in the axes of the holder. The directions of the move are open. */
    readonly hold: IAutoMovieDirections;

    /** The way of the thing in those axes. */
    readonly way: IAutoMovieMotionWay;
  }

  /** A held thing that moves in its holder. */
  export interface IRegrasp extends IAutoMovieMotionStart {
    /** How it moves. */
    readonly move: IChanges | ISlides;

    /** When it is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How the body stands when the new grip has it, or when it begins to slide. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Move a held thing in its holder without putting it down: shift, twist, roll, stow it in
   * the palm or pass it on.
   *
   * @returns The act with the moments `begin`, `regrasped` and `end`, at which the old grip
   *   has let go.
   */
  export function regrasp(props: IRegrasp): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ move, arrives, stance }) => move.type === "slides"
      ? {
          moments: [after("regrasped", at("way/slides/end"), 0), after("end", at("regrasped"), 0)],
          lasting: borne(stance, at("end")),
          way: [AutoMovieMotionContact.slide({ ...move.grip, id: "slides", location, from: at("begin"), hold: move.hold, way: move.way, lasts: arrives, stance: standing(stance) })],
        }
      : {
          moments: [after("regrasped", at("way/changes/contact"), 0), after("end", at("way/changes/parts"), 0)],
          lasting: borne(stance, at("end")),
          way: [
            AutoMovieMotionContact.handOver({
              id: "changes", location, from: at("begin"), giver: move.from, receiver: move.to, arrives, overlap: move.overlap, lasts: move.holds, place: null, stance: standing(stance),
            }),
            ...(move.closes === null ? [] : [AutoMovieMotionPosture.show({
              ...move.closes, id: "closes", location, from: at("changes/contact"), lasts: move.holds === null ? null : at("changes/end"),
            })]),
          ],
        });
  }
}
