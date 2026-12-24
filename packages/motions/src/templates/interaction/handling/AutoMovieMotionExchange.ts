import type {
  IAutoMovieFrameReference,
  IAutoMovieStagingAddition,
  IAutoMovieStagingAdditionWave,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { follows } from "../../../internal/statement/follows";
import { standing } from "../../../internal/statement/standing";
import { stated } from "../../../internal/statement/stated";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * What passes between partners: a thing that is offered, and ends that meet and are shaken.
 *
 * One declaration names both, so there is one clock and one place where they meet.
 */
export namespace AutoMovieMotionExchange {
  /** What both exchanges take. Bearings and balance are those of both bodies. */
  export interface IOffer
    extends
      IAutoMovieMotionStart,
      Pick<IAutoMovieMotionStance, "bearings" | "balanced"> {
    /** Where each end goes when it is over. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /** The partner takes the thing. */
  export interface ITakes {
    /** The variant. */
    readonly type: "takes";

    /** The holder `a` and the place `b` on the thing where it takes hold. */
    readonly grip: IAutoMovieMotionJoin;

    /** The members that close on the thing. `null`, further statements or nobody say it. */
    readonly closes: AutoMovieMotionClosing.IGrasp | null;

    /**
     * Where the giver's members open, counted from `offered`. They should be open when it lets
     * go at `leaves`. `null`, further statements or nobody say it.
     */
    readonly opens: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;

    /** How long the partner holds it after the giver has let go. `null`, to the end of the staging. */
    readonly holds: AutoMovieMotionWhen | null;
  }

  /** The partner reaches for the thing and stops short of it. The giver keeps it. */
  export interface IStops {
    /** The variant. */
    readonly type: "stops";

    /** The end of the partner and where it stops. */
    readonly place: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">;
  }

  /** The partner does nothing. The giver keeps the thing. */
  export interface IDeclines {
    /** The variant. */
    readonly type: "declines";
  }

  /** A thing that is offered. */
  export interface IHandOver extends IOffer {
    /**
     * The giver's grip. `null`, a statement of the author holds the thing, at least until
     * `leaves` where the partner takes it.
     */
    readonly grip: IAutoMovieMotionJoin | null;

    /** The frame of the thing that is offered, where, and when. */
    readonly offers: AutoMovieMotionReach.IThrough.IPlace;

    /** What the partner does. */
    readonly answer: ITakes | IStops | IDeclines;

    /** How the receiver stands then. The giver's stance is that of `offers`. */
    readonly receives: AutoMovieMotionReach.IThrough.IPlace["stance"];

    /**
     * How long the thing stays offered. Where the partner takes it, both hold it for that time.
     * Seconds hold exactly.
     */
    readonly dwell: AutoMovieMotionWhen;
  }

  /**
   * Offer a held thing to a partner, who takes it, stops short of it or declines.
   *
   * It is the whole exchange, so the receiver needs no act of its own.
   *
   * @returns The act with the moments `begin`, `offered`, `leaves` and `end`, which comes
   *   when every end has returned. A thing that is not taken stays with the giver.
   */
  export function handOver(props: IHandOver): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { grip, offers, answer, receives, dwell, bearings, balanced, returns },
    ) => {
      // One moment for all that ends then, so drawn seconds are drawn once.
      const stays: AutoMovieMotionWhen = dwell === 0 ? 0 : at("leaves");
      return {
        moments: [after("offered", at("way/offers/arrival"), 0), follows("leaves", at("offered"), dwell), ended(returns)],
        lasting: borne({ bearings, balanced }, at("end")),
        way: [
          brought("offers", location, at("begin"), offers, stays),
          ...(answer.type === "takes"
            ? [
                AutoMovieMotionContact.handOver({
                  id: "passes", location, from: at("begin"), giver: grip, receiver: answer.grip, arrives: at("offers/arrival"), overlap: stays,
                  lasts: answer.holds, place: null, stance: standing(receives),
                }),
                ...(answer.closes === null ? [] : [AutoMovieMotionClosing.close({
                  ...answer.closes, id: "closes", location, from: at("begin"), arrives: at("passes/contact"), closes: at("passes/parts"),
                  lasts: answer.holds === null ? null : at("passes/end"),
                })]),
                ...(answer.opens === null ? [] : [AutoMovieMotionPosture.show({ ...answer.opens, id: "opens", location, from: at("passes/contact"), lasts: 0 })]),
              ]
            : [
                ...(grip === null ? [] : [AutoMovieMotionContact.hold({ ...grip, id: "keeps", location, from: at("begin"), lasts: null, stance: UNSTATED })]),
                ...(answer.type === "declines" ? [] : [brought("stops", location, at("begin"), { ...answer.place, arrives: at("offers/arrival"), stance: receives }, stays)]),
              ]),
          ...returning(props, returns),
        ],
      };
    });
  }

  /** Ends that meet. */
  export interface IClasp {
    /** The variant. */
    readonly type: "shakes";

    /** What holds: two sites that face each other as `hold` states it. */
    readonly clasp: IAutoMovieMotionJoin;

    /** Each set of members that closes on the other end. Empty for ends that only touch. */
    readonly closes: readonly AutoMovieMotionClosing.IGrasp[];

    /** When the members have closed and the shake begins, counted from the touch. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /** The shake. `null`, both only hold. */
    readonly shake: IClasp.IShake | null;

    /** How long both hold on behind the shake. Seconds hold exactly. */
    readonly dwell: AutoMovieMotionWhen;
  }
  export namespace IClasp {
    /** A movement that both ends make together. */
    export interface IShake
      extends
        Pick<IAutoMovieStagingAdditionWave, "period">,
        Pick<IAutoMovieStagingAddition, "size"> {
      /**
       * The frames that move, one on each body, so that neither pulls the other one.
       *
       * @minItems 1
       */
      readonly frames: readonly [IAutoMovieFrameReference, ...IAutoMovieFrameReference[]];

      /** Unit direction in the world in which the first swing goes. */
      readonly along: IAutoMovieVector3;

      /**
       * Metres to each side. `size` lets it fall over the shake, as a clasp of hands does.
       *
       * @exclusiveMinimum 0
       */
      readonly amplitude: number;

      /** How long it lasts, more than 0, such as a whole number of periods. Seconds hold exactly. */
      readonly lasts: AutoMovieMotionWhen;

      /**
       * Seconds over which it grows and fades.
       *
       * @minimum 0
       */
      readonly ramp: number;
    }
  }

  /** The partner does not answer. */
  export interface IRefuses {
    /** The variant. */
    readonly type: "refuses";

    /** How long the end stays offered, more than 0. Seconds hold exactly. */
    readonly dwell: AutoMovieMotionWhen;
  }

  /** An end that is offered to a partner's. */
  export interface IHandshake extends IOffer {
    /**
     * The end that is offered, and where. The stance is that of its body. Where the partner
     * answers, the clasp decides the place, so state none that the shorter one cannot reach.
     * `null`, only the clasp says it.
     */
    readonly offers: AutoMovieMotionReach.IThrough.IPlace | null;

    /** When both meet, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** What the partner does. */
    readonly answer: IClasp | IRefuses;

    /** How the partner stands then. */
    readonly receives: AutoMovieMotionReach.IThrough.IPlace["stance"];
  }

  /**
   * Offer an end to a partner's, and clasp and shake them where the partner answers.
   *
   * It serves hands, paws and trunks. One relation holds both ends, and the members only
   * wish to touch.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`, which comes
   *   when every end has returned.
   */
  export function handshake(props: IHandshake): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { offers, arrives, answer, receives, bearings, balanced, returns },
    ) => {
      const shaken = answer.type === "refuses" ? 0 : (answer.shake?.lasts ?? 0);
      const parted = answer.type === "refuses" ? [follows("leaves", at("contact"), answer.dwell)] : [
        follows("closed", at("contact"), answer.loads), follows("shaken", at("closed"), shaken), follows("leaves", at("shaken"), answer.dwell),
      ];
      return {
        moments: [comes("contact", at("begin"), arrives), ...parted, ended(returns)],
        lasting: borne({ bearings, balanced }, at("end")),
        way: [
          ...(offers === null ? [] : [brought("offers", location, at("begin"), { ...offers, arrives: at("contact") }, at("leaves"))]),
          ...(answer.type === "refuses" ? [] : [
            AutoMovieMotionContact.hold({
              ...answer.clasp, id: "clasps", location, from: at("begin"), arrives: at("contact"), lasts: at("leaves"), stance: standing(receives),
            }),
            ...answer.closes.map((
              grasp: AutoMovieMotionClosing.IGrasp,
              index: number,
            ): StatementDraft => AutoMovieMotionClosing.close({
              ...grasp, id: `closes${index}`, location, from: at("begin"), arrives: at("contact"), closes: at("closed"), lasts: at("leaves"),
            })),
            ...(answer.shake === null ? [] : [shaking(props, answer.shake)]),
          ]),
          ...returning(props, returns),
        ],
      };
    });
  }

  function shaking(
    { location }: IOffer,
    { frames, along, amplitude, period, ramp, size }: IClasp.IShake,
  ): StatementDraft {
    return AutoMovieMotionPosture.layOver(
      stated({
        id: "shakes",
        location,
        from: at("closed"),
        lasts: at("shaken"),
        ramp,
        size,
        on: frames.map((frame: IAutoMovieFrameReference) => ({
          type: "frame" as const,
          frame,
          in: { type: "world" as const },
          move: along,
        })),
        law: { type: "wave" as const, period, sines: [{ amplitude, phase: 0 }] },
      }),
    );
  }

  function returning(
    { location }: IOffer,
    returns: IOffer["returns"],
  ): readonly StatementDraft[] {
    return returns.map(
      (
        place: AutoMovieMotionReach.IThrough.IPlace,
        index: number,
      ): StatementDraft =>
        brought(`returns${index}`, location, at("leaves"), place),
    );
  }

  function ended(returns: IOffer["returns"]): StatementDraft {
    return returns.length === 0
      ? after("end", at("leaves"), 0)
      : comesLast(
          "end",
          returns.map(
            (_: AutoMovieMotionReach.IThrough.IPlace, index: number) =>
              at(`way/returns${index}/arrival`),
          ),
        );
  }
}
