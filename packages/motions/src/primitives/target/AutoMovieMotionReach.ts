import type {
  AutoMovieStagingRank,
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingApproach,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInterval,
  IAutoMovieStagingMeetingClear,
  IAutoMovieStagingNumber,
  IAutoMovieStagingTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { based } from "../../internal/statement/based";
import { clockNumber } from "../../internal/statement/clockNumber";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { goalInterval } from "../../internal/statement/goalInterval";
import { labelled } from "../../internal/statement/labelled";
import { located } from "../../internal/statement/located";
import { posed } from "../../internal/statement/posed";
import { settled } from "../../internal/statement/settled";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedMoment } from "../../internal/statement/sharedMoment";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { stated } from "../../internal/statement/stated";
import { stood } from "../../internal/statement/stood";
import { windowOf } from "../../internal/statement/windowOf";
import { wished } from "../../internal/statement/wished";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPlacing } from "../act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionPose } from "../act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

const {
  act,
  at,
  borne,
  edge,
  label,
  lasts,
  leading,
  meets,
  shareOf,
  touchesOf,
} = labelled("Reach");

/** A finite stay still asks for the target at arrival when its end resolves to that same instant. */
function atArrival(
  stays: AutoMovieMotionWhen | null,
  end: IAutoMovieInstantReference | null,
): IAutoMovieInstantReference | IAutoMovieStagingGoal.IInterval {
  const arrival = at("arrival");
  return stays === 0 ? arrival : goalInterval(arrival, end);
}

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

    /** How far it may lie from there. Absent, as far as the staging allows. */
    readonly tolerance?: IAutoMovieStagingTolerance;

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
   * @returns The moments `begin` and `arrival`, plus `end` for a finite stay.
   */
  export function bring(props: IBring): IAutoMovieStagingGroup {
    return act(props, ({ arrives, stays, stance, ...target }) => {
      const kept: AutoMovieMotionWhen | null = stays === undefined ? 0 : stays;
      const { moments, end } = meets("arrival", arrives, kept);
      return {
        moments,
        lasting: borne(stance, end),
        way: [
          wished("arrives", atArrival(kept, end), target, at("begin")),
          ...stood(leading("arrival", arrives, end), at("arrival"), stance),
        ],
      };
    });
  }

  /** A frame that stays at a place. */
  export interface IKeep extends IAutoMovieMotionStart {
    /** What stays where. An axis that it leaves out is free. */
    readonly placing: IAutoMovieMotionPlacing;

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }

  /**
   * Keep a frame at a place for a time, within its spread.
   *
   * It is there from the begin on, so nothing states a way to it. As a wish it gives way to
   * contacts. A swimmer who treads water, a bird that hovers and a camera that is held still
   * keep different axes.
   *
   * @returns The act with `begin` and, for a finite duration, `end`.
   */
  export function keep(props: IKeep): IAutoMovieStagingGroup {
    return act(props, ({ placing, lasts: stays }) => {
      const { moments, end } = lasts("begin", stays);
      return {
        moments,
        way: [settled("stays", goalInterval(at("begin"), end), placing)],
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
     * The first target starts with the act unless it names a departure. A later end
     * that nothing led before may set out earlier unless its approach names a start.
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
        ): readonly StatementDraft[] => {
          const arrival = at(`arrival${index}`);
          const start = index === 0 ? at("begin") : undefined;
          const placesBody: boolean = stance.root !== null || stance.named.length !== 0;
          const motion: IAutoMovieStagingApproach = placesBody && approach?.from !== undefined
            ? { ...approach, from: sharedMoment(`@Reach/from${index}`, approach.from) }
            : approach ?? {};
          // An omitted departure lets the next approach overlap the preceding one.
          return [
            wished(`arrives${index}`, arrival, { ...target, approach: motion }, start),
            ...based(during(before(index), arrival), arrival, stance.joints, `at${index}`),
            ...posed(arrival, stance, `at${index}`, motion.from ?? start, true),
          ];
        }),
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
      readonly sets: IAutoMovieStagingNumber | null;
    }

    /** One place in the pass. */
    export interface IPlace extends ITarget, ILeaves {
      /**
       * Share of the pass at which the end is there.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly share: IAutoMovieStagingNumber;

      /**
       * Share until which it stays there. Absent, it only comes there.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly until?: IAutoMovieStagingNumber;
    }

    /** One contact in the pass. Both sites face each other. */
    export interface ITouch extends IAutoMovieMotionJoin, ILeaves {
      /**
       * Share of the pass at which it begins, or an instant of that pass.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly from: IAutoMovieStagingNumber | IAutoMovieInstantReference;

      /**
       * Share at which it ends. Beyond the total that `of` states it lasts into the next pass, and
       * that of the last pass ends with the act.
       *
       * @minimum 0
       */
      readonly to: IAutoMovieStagingNumber | IAutoMovieInstantReference;

      /**
       * Total of which all shares but `sets` are parts, such as the seconds of the pass where they
       * are seconds too. Absent, 1.
       *
       * @exclusiveMinimum 0
       */
      readonly of?: IAutoMovieStagingNumber;

      /**
       * Share of this very pass at which the end sets out, where the pass has led it elsewhere
       * before, such as a heel that comes down again over toes that stay. It then counts and not
       * `sets`.
       *
       * @minimum 0
       */
      readonly comes?: IAutoMovieStagingNumber | IAutoMovieInstantReference;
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
      const share = (value: IAutoMovieStagingNumber): IAutoMovieInstantReference => shareOf("pass", value);
      const sets = (
        id: string,
        value: IAutoMovieStagingNumber | null,
      ): readonly StatementDraft[] => value === null
        ? []
        : [after(id, share(sharedNumber(`@Reach/${id}`, value, true)), 0)];
      // Where no pass was before, this moment is the begin of the act.
      const before = (id: string): IAutoMovieInstantReference => ({ ...at(id), later: -1 });
      return {
        moments: [after("end", edge("way/pass", "end"), 0)],
        way: [{
          type: "cycle", id: "pass", label, from: at("begin"), until: { type: "passes", count }, period,
          members: [{
            phase: 0,
            statements: located(location, [
              ...places.flatMap((
                { share: from, until, sets: leaves, ...target }: IRepeat.IPlace,
                index: number,
              ): readonly StatementDraft[] => {
                const arrival = share(clockNumber(`@Reach/place${index}.from`, from, true));
                return [
                  ...sets(`placeSets${index}`, leaves),
                  wished(
                    `place${index}`,
                    until === undefined ? arrival : goalInterval(
                      arrival,
                      share(clockNumber(`@Reach/place${index}.until`, until, true)),
                    ),
                    target,
                    leaves === null ? undefined : before(`placeSets${index}`),
                  ),
                ];
              }),
              ...touchesOf("touch", touches),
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
    readonly within: IAutoMovieStagingNumber;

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
   * @returns The moments `begin` and `arrival`, plus `end` for a finite look.
   */
  export function look(props: ILook): IAutoMovieStagingGroup {
    return act(
      props,
      (
        { frame: source, axis, toward, within, arrives, lasts: stays, approach, by, rank },
      ) => {
        const frame = sharedFrame("@Reach/frame", source);
        const { moments, end } = meets("arrival", arrives, stays);
        return {
          moments,
          way: [
            stated({
              type: "goal" as const,
              id: "points",
              when: windowOf(atArrival(stays, end)),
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
    readonly margin: IAutoMovieStagingNumber;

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
}
