import type {
  AutoMovieStagingRank,
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingApproach,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInterval,
  IAutoMovieStagingMeetingClear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { act } from "../../internal/statement/act";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { based } from "../../internal/statement/based";
import { borne } from "../../internal/statement/borne";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { edge } from "../../internal/statement/edge";
import { keeping } from "../../internal/statement/keeping";
import { lasts } from "../../internal/statement/lasts";
import { leading } from "../../internal/statement/leading";
import { located } from "../../internal/statement/located";
import { meets } from "../../internal/statement/meets";
import { outward } from "../../internal/statement/outward";
import { posed } from "../../internal/statement/posed";
import { shareOf } from "../../internal/statement/shareOf";
import { stated } from "../../internal/statement/stated";
import { stood } from "../../internal/statement/stood";
import { touchesOf } from "../../internal/statement/touchesOf";
import { windowOf } from "../../internal/statement/windowOf";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPose } from "../act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

/**
 * An end that comes to a target, passes several, or points at one.
 *
 * A target is a frame, whether it rests or moves.
 */
export namespace AutoMovieMotionReach {
  /** An end and where it shall be. */
  export interface ITarget {
    /** The end. */
    readonly end: IAutoMovieFrameReference;

    /** Where it shall be. */
    readonly target: IAutoMovieFrameReference;

    /** What is wanted there in the axes of the target. An absent turn is open. */
    readonly hold?: IAutoMovieDirections;

    /** How it comes there. Its begin is that of the act unless it states one. */
    readonly approach?: IAutoMovieStagingApproach;

    /** Coordinates that may move for it. Absent, all that move the end. */
    readonly by?: readonly IAutoMovieCoordinateReference[];

    /** Its rank among the wishes. Absent, that of a goal. */
    readonly rank?: AutoMovieStagingRank;
  }

  /** An end that comes to a target. */
  export interface IBring extends IAutoMovieMotionStart, ITarget {
    /** When it is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it stays there and follows the target. Absent, it only comes there. `null`, to the end of the staging. */
    readonly stays?: AutoMovieMotionWhen | null;

    /** How the body stands when it is there. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Bring an end to a target.
   *
   * It is a wish and no hold, so it gives way to contacts and balance, and what is
   * missing is reported.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function bring(props: IBring): IAutoMovieStagingGroup {
    return act(props, ({ arrives, stays, stance, ...target }) => {
      const kept: AutoMovieMotionWhen | null = stays === undefined ? 0 : stays;
      const { moments, end } = meets("arrival", arrives, kept);
      return {
        moments,
        lasting: borne(stance, end),
        way: [
          wish("arrives", keeping("arrival", kept, end), target, at("begin")),
          ...stood(leading("arrival", arrives, end), at("arrival"), stance),
        ],
      };
    });
  }

  /** An end that passes several targets. */
  export interface IThrough extends IAutoMovieMotionStart {
    /**
     * The targets in order.
     *
     * @minItems 1
     */
    readonly targets: readonly [IThrough.IPlace, ...IThrough.IPlace[]];
  }
  export namespace IThrough {
    /**
     * One target. The first one sets out at the begin of the act. An end that comes later and
     * that nothing led before states the begin of its `approach`, else it may set out earlier.
     */
    export interface IPlace extends ITarget {
      /** When it is met, counted from the one before. */
      readonly arrives: AutoMovieMotionWhen;

      /** How the body stands then. */
      readonly stance: IAutoMovieMotionPose;
    }
  }

  /**
   * Lead ends through targets in turn as one movement.
   *
   * What bears the body meanwhile is stated beside it. Nothing stops at a target unless
   * the overlap of the next approach is 0 or a joint turns back there.
   *
   * @returns The act with the moments `begin` and `end`, and `arrival0` and so on for each
   *   target.
   */
  export function through(props: IThrough): IAutoMovieStagingGroup {
    return act(props, ({ targets }) => {
      const before = (index: number): IAutoMovieInstantReference => at(index === 0 ? "begin" : `arrival${index - 1}`);
      const placed: number = targets.findIndex((
        { stance: { root, named } }: IThrough.IPlace,
      ): boolean => root !== null || named.length > 0);
      return {
        moments: [
          ...targets.map((
            { arrives }: IThrough.IPlace,
            index: number,
          ): StatementDraft => comes(`arrival${index}`, before(index), arrives)),
          after("end", at(`arrival${targets.length - 1}`), 0),
        ],
        way: targets.flatMap((
          { stance, approach, ...target }: IThrough.IPlace,
          index: number,
        ): readonly StatementDraft[] => [
          // A stated begin would end the overlap with the target before, so only the first ones have it.
          wish(`arrives${index}`, at(`arrival${index}`), { ...target, approach: approach ?? {} }, index === 0 ? at("begin") : undefined),
          ...based(during(before(index), at(`arrival${index}`)), at(`arrival${index}`), stance.joints, `at${index}`),
          ...posed(at(`arrival${index}`), stance, `at${index}`, index === placed ? at("begin") : undefined),
        ]),
      };
    });
  }

  /** Ends that go to the same places again and again. */
  export interface IRepeat extends IAutoMovieMotionStart {
    /**
     * Where each end shall be in every pass. The first pass begins where the end then is, so
     * the last place is the one that it left when each pass shall be like the one before.
     *
     * @minItems 1
     */
    readonly places: readonly [IRepeat.IPlace, ...IRepeat.IPlace[]];

    /** What touches in every pass, such as the face of a hammer and a nail. */
    readonly touches: readonly IRepeat.ITouch[];

    /** Seconds of one pass. */
    readonly period: IAutoMovieStagingCycle["period"];

    /**
     * Number of passes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;
  }
  export namespace IRepeat {
    /** When an end leaves for what it does in the pass. */
    export interface ILeaves {
      /**
       * Share of the pass before at which the end sets out, not before what holds it there lets
       * go. The first pass has none before it, so there the end sets out with the act. State it
       * for the first thing that an end does in a pass. `null`, it sets out where a statement
       * last decided it, and where none did before the act, it may set out before the act.
       * What begins at share 0 states `null`, because the first pass leaves no time before it.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly sets: number | null;
    }

    /** One place in the pass. */
    export interface IPlace extends ITarget, ILeaves {
      /**
       * Share of the pass at which the end is there.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly share: number;

      /**
       * Share until which it stays there. Absent, it only comes there.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly until?: number;
    }

    /** One contact in the pass. Both sites face each other. */
    export interface ITouch extends IAutoMovieMotionJoin, ILeaves {
      /**
       * Share of the pass at which it begins.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly from: number | IAutoMovieNumberSum;

      /**
       * Share at which it ends.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly to: number | IAutoMovieNumberSum;

      /**
       * Total of which both shares are parts, such as the seconds of the pass where they are
       * seconds too. They are at most this then. Absent, 1.
       *
       * @exclusiveMinimum 0
       */
      readonly of?: number | IAutoMovieNumberSum;
    }
  }

  /**
   * Lead ends through places in every pass of a rhythm: hammering, sawing, stirring,
   * wiping, pecking, drumming, conducting, fanning.
   *
   * @returns The act with the moments `begin` and `end`. Its passes are the cycle `pass`.
   */
  export function repeat(props: IRepeat): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ places, touches, period, count }) => {
      // Every share lies in the present pass, so no moment behind it is asked for.
      const share = (value: number): IAutoMovieInstantReference => shareOf("pass", value, "pass");
      const sets = (
        id: string,
        value: number | null,
      ): readonly StatementDraft[] => (value === null ? [] : [after(id, share(value), 0)]);
      // Where no pass was before, this moment is the begin of the act.
      const before = (id: string): IAutoMovieInstantReference => ({ type: "instant", id, later: -1 });
      return {
        moments: [after("end", edge("way/pass", "end"), 0)],
        way: [{
          type: "cycle", id: "pass", from: at("begin"), until: { type: "passes", count }, period,
          members: [{
            phase: 0,
            // A pass is a scope of its own, so what the author named lies one further out.
            statements: located(location, [
              ...outward(places).flatMap((
                { share: from, until, sets: leaves, ...target }: IRepeat.IPlace,
                index: number,
              ): readonly StatementDraft[] => [
                ...sets(`placeSets${index}`, leaves),
                wish(`place${index}`, until === undefined ? share(from) : during(share(from), share(until)), target, leaves === null ? undefined : before(`placeSets${index}`)),
              ]),
              ...touchesOf("touch", outward(touches)),
            ]),
          }],
        }],
      };
    });
  }

  /** An axis that points at something. */
  export interface ILook extends IAutoMovieMotionStart {
    /** What points, such as an eye, a head, a barrel or a lamp. */
    readonly frame: IAutoMovieFrameReference;

    /** Its unit axis that points. */
    readonly axis: IAutoMovieVector3;

    /** What it points at. */
    readonly toward: IAutoMovieFrameReference;

    /**
     * Degrees by which it may miss.
     *
     * @minimum 0
     */
    readonly within: number;

    /** When it points there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it follows. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** How it comes there. Its begin is that of the act unless it states one. */
    readonly approach?: IAutoMovieStagingApproach;

    /** Coordinates that may move for it. Absent, all that turn the frame. */
    readonly by?: readonly IAutoMovieCoordinateReference[];

    /** Its rank among the wishes. Absent, that of a goal. */
    readonly rank?: AutoMovieStagingRank;
  }

  /**
   * Point an axis at a frame and follow it.
   *
   * Eyes and head are two acts, each with its own time and spread. To look around, to look back
   * and to glance at a clock are one or more such acts.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function look(props: ILook): IAutoMovieStagingGroup {
    return act(
      props,
      (
        { frame, axis, toward, within, arrives, lasts: stays, approach, by, rank },
      ) => {
        const { moments, end } = meets("arrival", arrives, stays);
        return {
          moments,
          way: [
            stated({
              type: "goal" as const,
              id: "points",
              when: windowOf(keeping("arrival", stays, end)),
              by,
              rank,
              approach: { from: at("begin"), ...approach },
              aim: {
                type: "measure" as const,
                within: { least: 0, most: within },
                measure: {
                  type: "angle" as const,
                  a: frame,
                  axisA: axis,
                  b: { type: "aimed" as const, from: frame, axis, toward },
                  axisB: axis,
                },
              },
            }),
          ],
        };
      },
    );
  }

  /** Two groups that keep apart. */
  export interface IApart extends IAutoMovieMotionStart {
    /** One group. */
    readonly a: IAutoMovieBodySet;

    /** The other group. */
    readonly b: IAutoMovieBodySet;

    /**
     * Metres between them.
     *
     * @minimum 0
     */
    readonly margin: number;

    /** Which of them goes out of the way. Absent, what the engine finds cheaper. */
    readonly yields?: IAutoMovieStagingMeetingClear["yields"];

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Keep two groups of solids apart, so that ways lead around.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function apart(props: IApart): IAutoMovieStagingGroup {
    return act(props, ({ a, b, margin, yields, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      const interval: IAutoMovieStagingInterval = during(at("begin"), end);
      return {
        moments,
        way: [
          {
            type: "meeting",
            id: "clear",
            during: interval,
            a,
            b,
            law: stated({ type: "clear" as const, margin, yields }),
          },
        ],
      };
    });
  }

  function wish(
    id: string,
    when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
    { end, target, hold, approach, by, rank }: ITarget,
    from?: IAutoMovieInstantReference,
  ): StatementDraft {
    return stated({
      type: "goal" as const,
      id,
      when: windowOf(when),
      by,
      rank,
      approach: from === undefined ? approach : { from, ...approach },
      aim: {
        type: "frame" as const,
        in: target,
        frame: end,
        hold: { ...OPEN_TURNS, ...hold },
      },
    });
  }
}
