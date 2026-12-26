import type {
  IAutoMovieStagingAddition,
  IAutoMovieStagingGroup,
  IAutoMovieStagingKeys,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import { act } from "../../internal/statement/act";
import { stated } from "../../internal/statement/stated";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";

/**
 * Coordinates that follow a signal whose times are known, such as the sounds of a
 * recorded line, a loudness, the speed of an engine or the switching of a lamp.
 *
 * What the signal means to a body is data of that body, so one signal plays on every
 * body that has such data.
 */
export namespace AutoMovieMotionSignal {
  /** One coordinate of the body. */
  export interface ICoordinate {
    /** Joint, share or channel of the body's rig. */
    readonly of: string;

    /** Axis of a joint with several, or `x`, `y` or `twist` of a ball. */
    readonly axis?: string;
  }

  /** What both kinds of signal take. */
  export interface IStart
    extends IAutoMovieMotionStart, Pick<IAutoMovieStagingKeys, "body" | "rank"> {}

  /** Named shapes that come at their times. */
  export interface ISpeak<Shape extends string> extends IStart {
    /** What each shape changes, counted from rest. What it does not name is at rest. */
    readonly shapes: Readonly<Record<Shape, readonly ISpeak.IChange[]>>;

    /**
     * Coordinates that belong to the signal alone, with their values at rest, such as a jaw
     * that speaks. The shapes are added to what the others do meanwhile, such as lips that
     * smile.
     */
    readonly owns: readonly ISpeak.IChange[];

    /**
     * When which shape is due, in the order of time and without overlap.
     *
     * @minItems 1
     */
    readonly cues: readonly [ISpeak.ICue<Shape>, ...ISpeak.ICue<Shape>[]];

    /**
     * Seconds in which one shape goes over into the next. A cue that is longer holds its shape
     * for the rest, a shorter one shows it in its middle, and a pause that is longer is at rest.
     *
     * @exclusiveMinimum 0
     */
    readonly change: number;
  }
  export namespace ISpeak {
    /** A number of one coordinate. */
    export interface IChange extends ICoordinate {
      /** In the unit of the coordinate. */
      readonly value: number;
    }

    /** One shape at its time. */
    export interface ICue<Shape extends string> {
      /** The shape. */
      readonly shape: Shape;

      /** Seconds after the begin of the act at which it is due. */
      readonly begin: number;

      /** Seconds after the begin of the act at which it is over. */
      readonly end: number;

      /**
       * How much of the shape shows. Absent, all of it.
       *
       * @minimum 0
       * @maximum 1
       */
      readonly share?: number;
    }
  }

  /**
   * Show named shapes at the times of a signal, such as the mouths of speech, the calls of
   * an animal or the states of a lamp.
   *
   * Shapes flow into each other and never beyond either of them, so lips that a shape closes
   * do close. A contact or a goal wins over them.
   *
   * @returns The act with the moments `begin` and `end`, at which the last shape has gone.
   */
  export function speak<Shape extends string>(props: ISpeak<Shape>): IAutoMovieStagingGroup {
    const { shapes, owns, cues, change, ...start } = props;
    return signalled(start, { type: "intervals", shapes, owns, cues, change }, 0);
  }

  /** Numbers that a signal has at its times. */
  export interface IMeasure extends IStart, Pick<IAutoMovieStagingAddition, "ramp"> {
    /**
     * The signal, in the order of time.
     *
     * @minItems 1
     */
    readonly samples: readonly [IMeasure.ISample, ...IMeasure.ISample[]];

    /**
     * What it moves.
     *
     * @minItems 1
     */
    readonly reads: readonly [IMeasure.IRead, ...IMeasure.IRead[]];
  }
  export namespace IMeasure {
    /** One number of the signal. */
    export interface ISample {
      /** Seconds after the begin of the act. */
      readonly second: number;

      /** The number, in the unit of the tables. */
      readonly number: number;
    }

    /** A coordinate and its table. */
    export interface IRead extends ICoordinate {
      /** Whether it belongs to the signal alone. If not, its values are added to what it does. */
      readonly owned: boolean;

      /**
       * Its values over the number, linear between rows and constant beyond.
       *
       * @minItems 1
       */
      readonly rows: readonly [IRow, ...IRow[]];
    }

    /** One row of a table. */
    export interface IRow {
      /** The number of the signal. Rows are in ascending order of it. */
      readonly number: number;

      /** The value there, in the unit of the coordinate. */
      readonly value: number;
    }
  }

  /**
   * Let coordinates follow the numbers of a signal, such as a needle and the shake of a hood
   * that follow the speed of an engine, or the bars of a mixing desk that follow a loudness.
   *
   * @returns The act with the moments `begin` and `end`, the time of the last sample.
   */
  export function measure(props: IMeasure): IAutoMovieStagingGroup {
    const { samples, reads, ramp, ...start } = props;
    return signalled(start, { type: "samples", samples, reads }, ramp);
  }
}

/** Keep the planned end outside the group that cancellation cuts. */
function signalled(
  { body, rank, ...start }: AutoMovieMotionSignal.IStart,
  source: IAutoMovieStagingTracks["source"],
  ramp: number,
): IAutoMovieStagingGroup {
  return {
    ...act(start, () => ({ moments: [], way: [] })),
    tracks: stated({ body, rank, from: "begin", end: "end", into: "way", prefix: "signal", source, ramp }),
  };
}
