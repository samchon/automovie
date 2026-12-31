import type {
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberDrawn,
  IAutoMovieStagingInstant,
  IAutoMovieStagingInterval,
  IAutoMovieStagingManner,
} from "@automovie/interface";

import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { shifted } from "../../internal/statement/shifted";

/**
 * Nobody does a thing twice alike: skill, habit and chance of whoever acts.
 *
 * Skill is a set of numbers of the act, such as how far a place and a moment are missed. There is no
 * general number for it. {@link offPlace} and {@link offMoment} draw the misses, and
 * {@link manner} gives them their seed. Without a manner nothing is missed.
 */
export namespace AutoMovieMotionVariation {
  /** How far something is missed, about the place or moment that is meant. */
  export interface ISpread extends Pick<IAutoMovieNumberDrawn, "deviation">, Required<Pick<IAutoMovieNumberDrawn, "most">> {
    /**
     * How the misses spread to either side of what is meant. A `lognormal` law has no
     * middle at 0 and so describes no miss.
     */
    readonly law: Exclude<IAutoMovieNumberDrawn["law"], "lognormal">;
  }

  /** How far a place is missed along its axes, metres. An axis that is absent is met exactly. */
  export interface ISpreadPlace {
    readonly x?: ISpread;
    readonly y?: ISpread;
    readonly z?: ISpread;
  }

  /** How somebody misses. */
  export interface IMiss<Spread> {
    /** What the body misses by at every occasion alike. Absent, it has no such habit. */
    readonly habit?: Spread;

    /** What it misses by besides, anew each time. Absent, nothing is left to chance. */
    readonly chance?: Spread;

    /** Tells the draws from others of the body. Equal where it misses by the same habit. */
    readonly key: string;
  }

  /** A place that is missed. */
  export interface IOffPlace extends IMiss<ISpreadPlace> {
    /** Where it is meant to be. */
    readonly target: IAutoMovieFrameReference;
  }

  /** The place that is met instead of the one that is meant. */
  export function offPlace(
    { target, habit, chance, key }: IOffPlace,
  ): IAutoMovieFrameReference {
    const offset = (
      from: IAutoMovieFrameReference,
      per: IAutoMovieNumberDrawn["per"],
      spread: ISpreadPlace | undefined,
    ): IAutoMovieFrameReference => {
      if (spread === undefined) return from;
      const { x, y, z } = spread;
      if (x === undefined && y === undefined && z === undefined) return from;
      return shifted(from, {
        ...(x === undefined ? {} : { x: missed(x, per, `${key} x`) }),
        ...(y === undefined ? {} : { y: missed(y, per, `${key} y`) }),
        ...(z === undefined ? {} : { z: missed(z, per, `${key} z`) }),
      });
    };
    return offset(offset(target, "body", habit), "occurrence", chance);
  }

  /** A moment that is missed, by seconds. */
  export interface IOffMoment extends IMiss<ISpread> {
    /** Id of the moment as it comes. */
    readonly id: string;

    /** Where the author calls it. */
    readonly location?: IAutoMovieCompilerLocation;

    /** When it is meant to be. */
    readonly planned: IAutoMovieInstantReference;
  }

  /**
   * The moment `id` that comes early or late beside the planned one, and before it `<id> by habit`.
   *
   * What comes later counts from its own plan, so chance does not add up.
   */
  export function offMoment(
    { id, location, planned, habit, chance, key }: IOffMoment,
  ): readonly [habit: IAutoMovieStagingInstant, moment: IAutoMovieStagingInstant] {
    const first: string = `${id} by habit`;
    const atLocation = location === undefined ? {} : { location };
    return [
      {
        ...after(first, planned, habit === undefined ? 0 : missed(habit, "body", key)),
        ...atLocation,
      },
      {
        ...after(id, at(first), chance === undefined ? 0 : missed(chance, "occurrence", key)),
        ...atLocation,
      },
    ];
  }

  /** Whose misses, values and shifts apply. */
  export interface IManner extends Pick<
    IAutoMovieStagingManner,
    "id" | "location" | "body" | "of" | "values" | "shift" | "seed"
  > {
    /** How long it acts so. */
    readonly during: IAutoMovieStagingInterval;
  }

  /**
   * The way in which a body does what is named, or all of its statements when `of` is absent.
   * Another seed is another body, or another day; `values` feed tables and `shift` offsets times, places or free pose.
   *
   * For a `nearest` answer with a worst second before the report adds opponents,
   * the report lists each manner meeting all three conditions:
   * - its resolved selection includes the statement, or it omits `of` and the
   *   statement names its body;
   * - the resolved manner has a nonzero `shift.time` or a nonzero component of
   *   `shift.place`;
   * - its scheduled interval overlaps the answer interval, including a shared
   *   endpoint.
   *
   * Each occurrence is checked separately. When another manner's table value
   * shifts a touch while the first manner's resolved shift is zero, the report
   * does not name the first manner solely because the time changed.
   */
  export function manner(props: IManner): IAutoMovieStagingManner {
    return { type: "manner", ...props };
  }
}

/** One draw about what is meant. It has no seed of its own: a manner of the body gives one, and without it nothing is drawn. */
function missed(
  spread: AutoMovieMotionVariation.ISpread,
  per: IAutoMovieNumberDrawn["per"],
  key: string,
): IAutoMovieNumberDrawn {
  return { type: "drawn", mean: 0, ...spread, per, key };
}
