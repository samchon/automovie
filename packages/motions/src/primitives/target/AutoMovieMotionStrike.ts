import type {
  IAutoMovieBodySet,
  IAutoMovieCompilerLocation,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingApproach,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { AHEAD } from "../../internal/statement/AHEAD";
import { LEVEL } from "../../internal/statement/LEVEL";
import { OPEN_PLACE } from "../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { follows } from "../../internal/statement/follows";
import { held } from "../../internal/statement/held";
import { joined } from "../../internal/statement/joined";
import { labelled } from "../../internal/statement/labelled";
import { located } from "../../internal/statement/located";
import { measured } from "../../internal/statement/measured";
import { placed } from "../../internal/statement/placed";
import { posed } from "../../internal/statement/posed";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedMoment } from "../../internal/statement/sharedMoment";
import { shifted } from "../../internal/statement/shifted";
import { stated } from "../../internal/statement/stated";
import { touching } from "../../internal/statement/touching";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionImpact } from "../act/IAutoMovieMotionImpact";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";
import type { IAutoMovieMotionWindupJoints } from "../act/IAutoMovieMotionWindupJoints";
import type { IAutoMovieMotionWindupPlace } from "../act/IAutoMovieMotionWindupPlace";

const { act, at, borne, edge, label, wound } = labelled("Strike");

/**
 * Something that is met or let go with speed: a blow, a swing of a tool, a throw, how what was
 * met leaves, and what follows from it.
 *
 * What two things do to each other when they meet is never decided here. It is the `law`
 * of the pair, which the author states.
 */
export namespace AutoMovieMotionStrike {
  /** The parts of a movement that winds up and goes through a moment. Seconds hold exactly. */
  export interface ITimes {
    /** When it turns, counted from the begin. */
    readonly preparation: AutoMovieMotionWhen;

    /** When the contact or the release comes, counted from the turning point, more than 0. */
    readonly delivery: AutoMovieMotionWhen;

    /**
     * When what still moves is at rest, counted from there. A joint is at rest
     * `begins (1 / share - 1)` seconds behind the contact, and an earlier moment cuts it.
     */
    readonly finish: AutoMovieMotionWhen;
  }

  /** An end that meets a target with speed. */
  export interface IStrike
    extends IAutoMovieMotionStart, IAutoMovieMotionImpact, ITimes {
    /**
     * How the coordinates come to the target that `windup` does not name. Its begin is that of
     * the act unless it states one. Behind a turning place it begins there.
     */
    readonly approach?: IAutoMovieStagingApproach;
  }

  /**
   * Bring an end from a turning point to a target with a speed.
   *
   * The end may be a fist, a foot, a head, a hoof, a beak, a bucket or the tip of a held
   * thing. A blow that is called off leaves the bearings and the law of the pair in
   * force, so what follows it hangs on that moment and not on `end`.
   *
   * It leaves open every joint that neither the windup nor the stance names.
   *
   * @returns The act with the moments `begin`, `turn`, `contact` and `end`.
   */
  export function strike(props: IStrike): IAutoMovieStagingGroup {
    return act(props, (given) => ({
      moments: times("contact", given),
      lasting: standing(given),
      way: blow(given),
    }));
  }

  /** A blow with something that is held. */
  export interface ISwing extends IStrike {
    /**
     * What holds the thing, from the begin on.
     *
     * @minItems 1
     */
    readonly grips: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** Until when it is held. `null`, to the end of the staging. */
    readonly holds: IAutoMovieInstantReference | null;
  }

  /**
   * Strike with a held thing, such as a bat, a racket, an axe or a sword.
   *
   * `end` is a frame of the thing. The attitude of the thing in its grips is what they
   * state.
   *
   * @returns The act with the moments `begin`, `turn`, `contact` and `end`.
   */
  export function swing(props: ISwing): IAutoMovieStagingGroup {
    return act(props, (given) => {
      const release = given.holds === null || given.grips.length === 1
        ? given.holds : sharedMoment("@Strike/holds", given.holds);
      return {
        moments: times("contact", given),
        lasting: [
          ...standing(given),
          ...given.grips.map((
            grip: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft => joined(`grip${index}`, during(at("begin"), release), grip.a, grip.b, grip)),
        ],
        way: blow(given),
      };
    });
  }

  /** The release after movements of single joints. */
  export interface IFromJoints extends IAutoMovieMotionWindupJoints {
    /** Where the thing is at the release. Absent, where the joints bring it. */
    readonly release?: IAutoMovieFrameReference;
  }

  /** The release after a turning point of the thing itself. */
  export interface IFromPlace extends IAutoMovieMotionWindupPlace {
    /** Where the thing is at the release. The turning point is stated in its axes. */
    readonly release: IAutoMovieFrameReference;
  }

  /** The thing leaves with a stated speed. */
  export interface ILeavesSpeed
    extends
      Required<Pick<IAutoMovieStagingAimFrame, "velocity" | "speedTolerance">>,
      Pick<IAutoMovieStagingAimFrame, "turnTolerance"> {
    /** The variant. */
    readonly type: "speed";

    /** The frame in whose axes the speed is stated and against which it counts. */
    readonly in: IAutoMovieFrameReference;
  }

  /** The thing reaches a place. The speed with which it leaves follows. A place that it misses fails the compilation. */
  export interface ILeavesPlace {
    /** The variant. */
    readonly type: "place";

    /** The place. */
    readonly target: IAutoMovieFrameReference;

    /** Its attitude there. Absent, open. */
    readonly hold?: IAutoMovieDirections;

    /** When it is there, counted from the release. */
    readonly arrives: AutoMovieMotionWhen;
  }

  /** A thing that is let go with speed. */
  export interface ILaunch
    extends
      IAutoMovieMotionStart,
      Omit<IAutoMovieMotionStance, "joints">,
      ITimes {
    /** The frame of the thing that flies, such as its middle. */
    readonly thrown: IAutoMovieFrameReference;

    /**
     * What holds it from the begin to the release. Empty, a statement of the author does so
     * and ends at `release`.
     */
    readonly grips: readonly IAutoMovieMotionJoin[];

    /** Turning point and movement through the release. */
    readonly windup: IFromJoints | IFromPlace;

    /** How the thing leaves. */
    readonly leaves: ILeavesSpeed | ILeavesPlace;
  }

  /**
   * Let a thing go so that it flies with a speed or to a place.
   *
   * It may be thrown, tossed, kicked off a foot that carries it or shot by a string. After
   * the release nothing leads it but weight, air and what it meets.
   *
   * @returns The act with the moments `begin`, `turn`, `release` and `end`, and `arrival`
   *   where it reaches a place.
   */
  export function launch(props: ILaunch): IAutoMovieStagingGroup {
    return act(props, (given) => {
      const { grips, windup, leaves } = given;
      const thrown = windup.release === undefined
        ? given.thrown : sharedFrame("@Strike/thrown", given.thrown);
      const release = windup.type === "joints"
        ? windup.release : sharedFrame("@Strike/release", windup.release);
      // Behind a turning place the way to the release goes on from there.
      const approach: IAutoMovieStagingApproach = windup.type === "joints" ? { from: at("begin") } : {};
      return {
        moments: [...times("release", given), ...(leaves.type === "place" ? [comes("arrival", at("release"), leaves.arrives)] : [])],
        lasting: borne(given, at("end")),
        way: [
          ...grips.map((
            grip: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft => joined(`grip${index}`, during(at("begin"), at("release")), grip.a, grip.b, grip)),
          ...(windup.type === "joints"
            ? wound(windup.joints, "release")
            : [{ ...placed("back", at("turn"), thrown, shifted(held(release!, at("release")), windup.turn)), approach: { from: at("begin") } }]),
          ...(release === undefined ? [] : [{ ...placed("leaves", at("release"), thrown, release), approach }]),
          leaves.type === "speed" ? { ...leaving(thrown, at("release"), leaves), approach } : reached("arrival", thrown, leaves),
          ...posed(at("release"), given, "", at("begin")),
        ],
      };
    });
  }

  /** A thing that goes on after something has met it. It begins with the touch. */
  export interface ISend extends IAutoMovieMotionStart {
    /** The frame of the thing that flies, such as its middle. */
    readonly thing: IAutoMovieFrameReference;

    /** How it leaves. */
    readonly leaves: ILeavesSpeed | ILeavesPlace;
  }

  /**
   * Say with which speed, or to which place, a thing leaves what has met it.
   *
   * It leaves as stated, and what strikes it keeps the way that its own act gives it. So state a
   * leaving that this blow can give. The report warns of another one, and what leaves more slowly
   * than the striking side goes on is run into. A ball that is stopped dead leaves with the speed 0.
   *
   * @returns The act with the moments `begin` and `end`, which comes with the arrival where the
   *   thing reaches a place and with the touch where it leaves with a speed.
   */
  export function send(props: ISend): IAutoMovieStagingGroup {
    return act(props, ({ thing, leaves }) => (leaves.type === "speed"
      ? {
          moments: [after("end", at("begin"), 0)],
          way: [leaving(thing, at("begin"), leaves)],
        }
      : {
          moments: [comes("end", at("begin"), leaves.arrives)],
          way: [reached("end", thing, leaves)],
        }));
  }

  /** What may be met, and what then happens. */
  export interface IOutcomes {
    /** Id of the group in the staging, without a slash. */
    readonly id: string;

    /** Where the author calls it. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Nothing before this moment counts. */
    readonly after: IAutoMovieInstantReference;

    /** The moment at which it is over when nothing has touched. */
    readonly latest: IAutoMovieInstantReference;

    /**
     * What may touch, in the order in which it counts when several touch at once.
     *
     * @minItems 1
     */
    readonly cases: readonly [IOutcomes.ICase, ...IOutcomes.ICase[]];

    /** What happens when nothing has touched. */
    readonly otherwise: readonly IAutoMovieStagingStatement[];
  }
  export namespace IOutcomes {
    /** One pair that may touch. */
    export interface ICase {
      /** Id of the case, without a slash. `otherwise` is taken. */
      readonly id: string;

      /** One group of solids. */
      readonly a: IAutoMovieBodySet;

      /** The other group. */
      readonly b: IAutoMovieBodySet;

      /**
       * What happens then. It begins at `met` and changes nothing before.
       *
       * Who did not foresee the touch answers it later. A hand changes its way 100 to 230 ms
       * after its target jumped, as Wissing et al. 2020 quote from earlier work
       * (https://pmc.ncbi.nlm.nih.gov/articles/PMC7473537/). So let such an answer begin some
       * time after `met`. What the touch itself does to a body, and what was planned, needs
       * no delay.
       */
      readonly statements: readonly IAutoMovieStagingStatement[];
    }
  }

  /**
   * Answer the first of several touches, or that none came.
   *
   * To stop a blow at the touch, give `met` as its `until`. The statements of a case find each
   * other first and then what stands where the author calls this function. A `../` leaves the case,
   * and passes by the group of this function, whose own moments are not among the names of the author.
   *
   * @returns A group with the moments `begin`, `met` and `end`. `met` always comes, and
   *   `end` is that of the taken case.
   */
  export function outcomes(
    { id, location, after: from, latest, cases, otherwise }: IOutcomes,
  ): IAutoMovieStagingGroup {
    const groups = cases.map(({ id: name, a, b, statements }) => ({ id: name, when: touching(a, b), statements }));
    return stated({
      type: "group" as const,
      id,
      location,
      label,
      statements: located(location, [
        after("begin", from, 0),
        {
          type: "instant",
          id: "met",
          at: {
            type: "event",
            after: at("begin"),
            that: {
              type: "any",
              of: [
                ...groups.map(({ when }) => when),
                { type: "after", moment: latest },
              ],
            },
          },
        },
        {
          type: "choice",
          id: "outcome",
          at: at("met"),
          groups: [
            ...groups,
            { id: "otherwise", statements: otherwise },
          ],
        },
        after("end", edge("outcome", "end"), 0),
      ]),
    });
  }

  function times(
    through: "contact" | "release",
    { preparation, delivery, finish }: ITimes,
  ): readonly StatementDraft[] {
    return [
      follows("turn", at("begin"), preparation),
      follows(through, at("turn"), delivery),
      follows("end", at(through), finish),
    ];
  }

  /** What outlasts a blow that is called off. */
  function standing(
    { between, law, ...stance }: Pick<IStrike, "between" | "law" | "bearings" | "balanced">,
  ): readonly StatementDraft[] {
    return [
      {
        type: "meeting",
        id: "touch",
        during: during(at("begin"), null),
        a: between.a,
        b: between.b,
        law,
      },
      ...borne(stance, at("end")),
    ];
  }

  function blow(
    { end: tip, target: mark, hold, speed, windup, approach, ...stance }: Omit<IStrike, "id" | "location">,
  ): readonly StatementDraft[] {
    const repeated: boolean = windup.type === "place" || speed !== null;
    const end = repeated ? sharedFrame("@Strike/end", tip) : tip;
    const target = repeated ? sharedFrame("@Strike/target", mark) : mark;
    const contact = at("contact");
    return [
      ...(windup.type === "joints"
        ? wound(windup.joints, "contact")
        : [{ ...placed("back", at("turn"), end, shifted(held(target, contact), windup.turn)), approach: { from: at("begin") } }]),
      {
        ...placed("arrives", contact, end, target, hold),
        approach: { from: at(windup.type === "joints" ? "begin" : "turn"), ...approach },
      },
      ...(speed === null ? [] : [measured(
        // `along` may have any length, so the rate is read along +Z of the target turned that way.
        "speed", contact, { type: "rate", of: { type: "distance", from: shifted(target, undefined, { ...LEVEL, align: { ahead: speed.along, ...(speed.reflect === undefined ? {} : { reflect: speed.reflect }) } }), to: end, along: AHEAD } },
        { least: speed.value, most: speed.value }, speed.tolerance,
      )]),
      ...posed(contact, stance, "", at("begin")),
    ];
  }

  /** The place to which a thing is sent. Its flight is found for it, so the place is a demand. */
  function reached(
    moment: string,
    thing: IAutoMovieFrameReference,
    { target, hold }: ILeavesPlace,
  ): StatementDraft {
    return {
      ...placed("arrives", at(moment), thing, target, hold),
      required: true,
    };
  }

  function leaving(
    thrown: IAutoMovieFrameReference,
    moment: IAutoMovieInstantReference,
    { in: carrier, velocity, speedTolerance, turnTolerance }: ILeavesSpeed,
  ): Omit<IAutoMovieStagingGoal, "location"> {
    return {
      type: "goal",
      id: "leavesWith",
      when: { type: "moment", at: moment },
      aim: stated({
        type: "frame" as const,
        in: carrier,
        frame: thrown,
        velocity,
        speedTolerance,
        turnTolerance,
        hold: { ...OPEN_PLACE, ...OPEN_TURNS },
      }),
    };
  }
}
