import type { IAutoMovieCompilerLocation, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingInstant, IAutoMovieStagingInterval, IAutoMovieStagingManner } from "@automovie/interface";

import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { shifted } from "../../internal/statement/shifted";
import { drawnOff } from "../../internal/variation/drawnOff";

/**
 * Nobody does a thing twice alike: skill, habit and chance of whoever acts.
 *
 * Skill is a set of numbers of the act, such as how far a place and a moment are missed. There is no
 * general number for it. {@link offPlace} and {@link offMoment} draw the misses, and
 * {@link manner} gives them their seed. Without a manner nothing is missed.
 */
export namespace AutoMovieMotionVariation {
  /** How somebody misses. */
  export interface IMiss {
    /**
     * Share of the variance that is the habit of the body, the same at every occasion. The rest is
     * chance and differs each time. From 0 to 1.
     */
    readonly habit: number;

    /** Tells the draws from others of the body. Equal where it misses by the same habit. */
    readonly key: string;

    /**
     * Standard deviations at which each draw is cut off. 2 when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly cut?: number;
  }

  /**
   * The numbers of an act between two sets of its author, such as those of a beginner and of a master,
   * each as far on its way as the others.
   *
   * @param share 0 for the first set and 1 for the second one.
   */
  export function between<Name extends string>(first: Readonly<Record<Name, number>>, second: Readonly<Record<Name, number>>, share: number): Readonly<Record<Name, number>> {
    const names = Object.keys(first) as Name[];
    return Object.fromEntries(names.map((name) => [name, (1 - share) * first[name] + share * second[name]])) as Record<Name, number>;
  }

  /** A place that is missed. */
  export interface IOffPlace extends IMiss {
    /** Where it is meant to be. */
    readonly target: IAutoMovieFrameReference;

    /** Standard deviation along the axes of the place, metres. An axis that is absent is met exactly. */
    readonly by: { readonly x?: number; readonly y?: number; readonly z?: number };
  }

  /** The place that is met instead of the one that is meant. */
  export function offPlace({ target, by, habit, key, cut }: IOffPlace): IAutoMovieFrameReference {
    const axes = (["x", "y", "z"] as const).flatMap((axis) => (by[axis] === undefined ? [] : [[axis, by[axis]] as const]));
    const drawn = (per: "body" | "occurrence", share: number) => Object.fromEntries(axes.map(([axis, deviation]) => [axis, drawnOff(deviation, share, per, `${key} ${axis}`, cut)]));
    return shifted(shifted(target, drawn("body", habit)), drawn("occurrence", 1 - habit));
  }

  /** A moment that is missed. */
  export interface IOffMoment extends IMiss {
    /** Id of the moment as it comes. */
    readonly id: string;

    /** Where the author calls it. */
    readonly location?: IAutoMovieCompilerLocation;

    /** When it is meant to be. */
    readonly planned: IAutoMovieInstantReference;

    /** Standard deviation, seconds. */
    readonly by: number;
  }

  /**
   * The moment `id` that comes early or late beside the planned one, and before it `<id> by habit`.
   *
   * What comes later counts from its own plan, so chance does not add up.
   */
  export function offMoment({ id, location, planned, by, habit, key, cut }: IOffMoment): readonly [habit: IAutoMovieStagingInstant, moment: IAutoMovieStagingInstant] {
    const first: string = `${id} by habit`;
    return [{ ...after(first, planned, drawnOff(by, habit, "body", key, cut)), location }, { ...after(id, at(first), drawnOff(by, 1 - habit, "occurrence", key, cut)), location }];
  }

  /** Whose misses are drawn. */
  export interface IManner extends Pick<IAutoMovieStagingManner, "id" | "location" | "body" | "seed"> {
    /** Ids of the acts and moments whose numbers it draws. Both moments of {@link offMoment} count. */
    readonly of: readonly string[];

    /** How long it acts so. */
    readonly during: IAutoMovieStagingInterval;
  }

  /** The way in which a body does what is named. Another seed is another body, or another day. */
  export function manner(props: IManner): IAutoMovieStagingManner {
    return { type: "manner", ...props };
  }
}
