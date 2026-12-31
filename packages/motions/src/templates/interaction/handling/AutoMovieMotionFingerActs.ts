import type {
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { after } from "../../../internal/statement/after";
import { brought } from "../../../internal/statement/brought";
import { labelled } from "../../../internal/statement/labelled";
import { returned } from "../../../internal/statement/returned";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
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

const own = labelled("FingerActs");
const { act, at, borne } = own;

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
    return act(props, ({ voices, stance, places, returns }) => {
      const back = returned(location, at("typed"), returns, own);
      // The whole act bears the body, so its support outlasts the taps and a cut.
      return { moments: [after("typed", at("way/taps/end"), 0), back.end], lasting: borne(stance, at("end")), way: [
        // The supporting frames arrive before any voice touches, in either voice order.
        ...(places.length === 0 ? [] : [{
          type: "instant" as const,
          id: "ready",
          bounds: [
            ...places.map((_, index: number) => ({ after: at(`places${index}/arrival`), least: 0 })),
            ...voices.map(({ id }) => ({ after: at(`taps/way/${id}/contact0`), most: 0 })),
          ],
        }]),
        AutoMovieMotionHandling.play({
          id: "taps",
          location,
          from: at("begin"),
          voices,
          supports: [],
          stance: standing(stance),
        }),
        ...places.map((
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ): StatementDraft => brought(`places${index}`, location, at("begin"), place, at("taps/end"))),
        ...back.way,
      ] };
    });
  }

  /** A leaf that turns about a hinge. */
  export interface ITurnPage extends IAutoMovieMotionStart {
    /** The holder `a` and the edge `b` of the leaf. */
    readonly grip: IAutoMovieMotionJoin;

    /** The hinge of the leaf. */
    readonly hinge: IAutoMovieCoordinateReference;

    /** Its value while the leaf still lies, degrees. The turn begins there as the edge is held. */
    readonly lies: IAutoMovieStagingNumber;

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
      ({ grip, hinge, lies, angle, arrives, turns, pace, stance, returns }) => ({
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
            // A pace runs only between two stated values, so the turn states where it begins.
            values: [{ value: lies, when: 0 }, { value: angle, when: turns }],
            pace,
          }),
          ...(returns === null ? [] : [brought("returns", location, at("turns/end"), returns)]),
        ],
      }),
    );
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
  export function countMoney({ until, ...props }: ICountMoney): IAutoMovieStagingGroup {
    const { location } = props;
    // Each piece owns its interruptible motion and the supports that outlast it.
    const cut = until === undefined ? {} : { until: sharedMoment("@FingerActs/cut", until) };
    return act(props, ({ pieces }) => ({
      moments: [
        ...pieces.map((_: ICountMoney.IPiece, index: number): StatementDraft => after(`counted${index}`, at(`piece${index}/leaves`), 0)),
        after("end", at(`piece${pieces.length - 1}/end`), 0),
      ],
      lasting: pieces.map(
        (piece: ICountMoney.IPiece, index: number): StatementDraft =>
          AutoMovieMotionHandling.putDown({
            ...piece,
            ...cut,
            id: `piece${index}`,
            location,
            from: index === 0 ? at("begin") : at(`piece${index - 1}/end`),
          }),
      ),
      way: [],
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
