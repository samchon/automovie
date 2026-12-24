import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { facing } from "../../../internal/statement/facing";
import { follows } from "../../../internal/statement/follows";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * Ends that touch a body, a partner or a thing and leave it again.
 *
 * An end is a site: a palm, a fingertip, a mouth, a muzzle, the rim of a glass. What it
 * touches is a site too and may move.
 */
export namespace AutoMovieMotionTouch {
  /** What every end of a touch may do besides. */
  export interface IBeside {
    /** How its members stand meanwhile, such as a finger that points. `null`, further statements or nobody say it. */
    readonly shape: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;

    /** Where the end goes then, counted from when it leaves. `null`, further statements or nobody say it. */
    readonly returns: AutoMovieMotionReach.IThrough.IPlace | null;
  }

  /** The end lies on its place, still or stroking it. */
  export interface IRests extends IBeside {
    /** The variant. */
    readonly type: "rests";

    /**
     * What is touched, `a`, and the end `b`. Both sites face each other. `hold` states what
     * the end may do there, and `load` how hard it presses.
     */
    readonly touch: IAutoMovieMotionJoin;

    /** Strokes over the place, along directions that `hold` leaves open. `null`, it lies still. */
    readonly strokes: Pick<AutoMovieMotionPosture.ILayOver, "on" | "law" | "ramp"> | null;
  }

  /** The end is drawn over its place once and touches it all the way, or turns there. */
  export interface ISlides extends IBeside {
    /** The variant. */
    readonly type: "slides";

    /**
     * What is touched, `a`, the end `b`, and the way of the end in the axes of `a`. Both sites
     * face each other, and `hold` leaves open what the way changes. A cup that is tipped at
     * the lips has a way that stays at one place and turns.
     */
    readonly slides: Omit<AutoMovieMotionContact.ISlide, keyof IAutoMovieMotionStart | "arrives" | "lasts" | "stance">;
  }

  /** The end taps: it leaves the place and comes back in every pass. */
  export interface ITaps extends IBeside {
    /** The variant. */
    readonly type: "taps";

    /** Places and touches of one pass, and how many there are. The passes begin with the act. */
    readonly taps: Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart>;
  }

  /** The end misses its place on purpose, or stops short of it. */
  export interface IMisses extends IBeside {
    /** The variant. */
    readonly type: "misses";

    /** Where it is instead, such as a place beside the partner that moves with it. */
    readonly place: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">;
  }

  /** What an end does at its place. */
  export type IEnd = IRests | ISlides | ITaps | IMisses;

  /** Ends that touch. */
  export interface ITouch extends IAutoMovieMotionStart {
    /**
     * The ends.
     *
     * @minItems 1
     */
    readonly ends: readonly [IEnd, ...IEnd[]];

    /** When they are there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long they stay. Ends that tap have the time of their passes. */
    readonly lasts: AutoMovieMotionWhen;

    /** How the body stands when they are there, such as how far it leans for a kiss. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Touch places, stay, stroke or tap there, and come back.
   *
   * A hand on the heart, a kiss, a whisper, a pat on a shoulder, a head that is laid on one,
   * the burping of an infant and a nose at a hand are this act with other sites.
   *
   * An end may come to the face of its own body: a finger on the nose, a palm over the mouth,
   * a tissue drawn over the lips, a brush at the teeth, a comb in the hair, the rim of a cup at
   * the lips, a phone at the ear, a cigarette that is smoked. The end is then a site of the hand
   * or of the thing. The grip of the thing is an act of its own and lasts on. A chin that is
   * stroked, temples that are rubbed, a face in the hands, an ear that is cupped and palms that
   * are joined, rubbed or clapped are such touches too.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`, which comes
   *   when the last end has returned.
   */
  export function touch(props: ITouch): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ ends, arrives, lasts, stance }) => ({
      moments: [
        comes("contact", at("begin"), arrives), comes("leaves", at("contact"), lasts),
        comesLast("end", [at("leaves"), ...ends.flatMap((
          { type, returns }: IEnd,
          index: number,
        ) =>
          (returns !== null ? [at(`way/returns${index}/arrival`)] : type === "taps" ? [at(`way/taps${index}/end`)] : []))]),
      ],
      lasting: borne(stance, at("end")),
      way: [
        ...ends.flatMap((
          end: IEnd,
          index: number,
        ): readonly StatementDraft[] => {
          const left = at(end.type === "taps" ? `taps${index}/end` : "leaves");
          return [
            ...touching(props, end, index),
            ...(end.shape === null ? [] : [AutoMovieMotionPosture.show({ ...end.shape, id: `shape${index}`, location, from: at("begin"), lasts: left })]),
            ...(end.returns === null ? [] : [brought(`returns${index}`, location, left, end.returns)]),
          ];
        }),
        ...stood(leading("contact", arrives, at("leaves")), at("contact"), stance),
      ],
    }));
  }

  /** Ends of partners that meet for a moment. */
  export interface IHighFive extends IAutoMovieMotionStart {
    /**
     * What meets, pair by pair, face to face: two palms, two fists, the rims of the glasses
     * of a round. With how much speed they meet and part is `speed` of `begin` and `end`.
     *
     * @minItems 1
     */
    readonly meets: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** Where ends are when they meet. Empty, the reach of the partners decides it. */
    readonly offers: readonly Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">[];

    /** When they meet, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long they stay together, more than 0. Seconds hold exactly. */
    readonly dwell: AutoMovieMotionWhen;

    /** Where ends go then, counted from `leaves`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the bodies stand when they meet. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Let ends of two or more partners meet and part: high five, low five, bump of fists, toast.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`.
   */
  export function highFive(props: IHighFive): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ meets, offers, arrives, dwell, returns, stance }) => {
      const back = returned(location, at("leaves"), returns);
      return {
        moments: [comes("contact", at("begin"), arrives), follows("leaves", at("contact"), dwell), back.end],
        lasting: borne(stance, at("end")),
        way: [
          ...meets.map((
            join: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.rest({ ...join, id: `meets${index}`, location, from: at("begin"), arrives: at("contact"), lasts: at("leaves"), stance: UNSTATED })),
          ...offers.map((
            place: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">,
            index: number,
          ): StatementDraft =>
            brought(`offers${index}`, location, at("begin"), { ...place, arrives: at("contact") })),
          ...stood(leading("contact", arrives, at("leaves")), at("contact"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** A touch that is sent to somebody. */
  export interface IBlownKiss extends IAutoMovieMotionStart {
    /** What is touched, `a`, such as the lips, and the end `b`. Both sites face each other. */
    readonly touch: IAutoMovieMotionJoin;

    /** When the end is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it stays there, more than 0. */
    readonly dwell: AutoMovieMotionWhen;

    /** Where the end is led then, counted from `leaves`, such as toward the partner. */
    readonly sends: AutoMovieMotionReach.IThrough.IPlace;

    /** How its members open on the way, counted from `leaves`. `null`, further statements or nobody say it. */
    readonly opens: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;

    /** How long it stays there. */
    readonly stays: AutoMovieMotionWhen;

    /** Where it goes then. `null`, further statements or nobody say it. */
    readonly returns: AutoMovieMotionReach.IThrough.IPlace | null;

    /** How the body stands at the touch. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Touch a place and send the touch on.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves`, `sent` and `end`.
   */
  export function blownKiss(props: IBlownKiss): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ touch: join, arrives, dwell, sends, opens, stays, returns, stance }) => ({
        moments: [
          after("contact", at("way/touches/contact"), 0),
          after("leaves", at("way/touches/end"), 0),
          after("sent", at("way/sends/arrival"), 0),
          after(
            "end",
            at(returns === null ? "way/sends/end" : "way/returns/arrival"),
            0,
          ),
        ],
        lasting: borne(stance, at("end")),
        way: [
          AutoMovieMotionContact.rest({
            ...join,
            id: "touches",
            location,
            from: at("begin"),
            arrives,
            lasts: dwell,
            stance: standing(stance),
          }),
          brought("sends", location, at("touches/end"), sends, stays),
          ...(opens === null ? [] : [AutoMovieMotionPosture.show({ ...opens, id: "opens", location, from: at("touches/end"), lasts: 0 })]),
          ...(returns === null ? [] : [brought("returns", location, at("sends/end"), returns)]),
        ],
      }),
    );
  }

  /** What an end does at its place. */
  function touching(
    { location }: IAutoMovieMotionStart,
    end: IEnd,
    index: number,
  ): readonly StatementDraft[] {
    switch (end.type) {
      case "rests":
        return [
          AutoMovieMotionContact.rest({
            ...end.touch,
            id: `rests${index}`,
            location,
            from: at("begin"),
            arrives: at("contact"),
            lasts: at("leaves"),
            stance: UNSTATED,
          }),
          ...(end.strokes === null ? [] : [AutoMovieMotionPosture.layOver({ ...end.strokes, id: `strokes${index}`, location, from: at("contact"), lasts: at("leaves") })]),
        ];
      case "slides":
        return [
          AutoMovieMotionContact.slide({
            ...end.slides,
            b: facing(end.slides.b),
            id: `slides${index}`,
            location,
            from: at("begin"),
            arrives: at("contact"),
            lasts: at("leaves"),
            stance: UNSTATED,
          }),
        ];
      case "taps":
        return [
          AutoMovieMotionReach.repeat({
            ...end.taps,
            id: `taps${index}`,
            location,
            from: at("begin"),
          }),
        ];
      case "misses":
        return [
          brought(
            `misses${index}`,
            location,
            at("begin"),
            { ...end.place, arrives: at("contact") },
            at("leaves"),
          ),
        ];
    }
  }
}
