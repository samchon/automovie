import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMoviePartAttachment,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { attachPart } from "../../internal/control/attachPart";
import { turnControl } from "../../internal/control/turnControl";

/**
 * Exposed part controls and timed port-to-port attachment intervals.
 *
 * Factories construct plain serializable declarations only. Control values are unwrapped
 * degrees over positive durations in seconds; attachments act across half-open `[from, to)`
 * intervals between two independent staged bodies.
 */
export namespace AutoMovieMotionControl {
  /** One linear turn of an exposed control on a staged body. */
  export type ITurn = ITurn.IConstant | ITurn.IRamped;
  export namespace ITurn {
    /** What turns, between which values and when. */
    export interface IBase {
      /** Group id scoping the published `begin` and `end` instants, without a slash. */
      readonly id: string;

      /** Authored source location carried for diagnostics. */
      readonly location?: IAutoMovieCompilerLocation;

      /** Staging body id whose exposed control turns. */
      readonly body: string;

      /** Public control name exposed by `body`. */
      readonly control: string;

      /** Starting control value in unwrapped degrees. */
      readonly from: IAutoMovieStagingNumber;

      /** Ending control value in unwrapped degrees. */
      readonly to: IAutoMovieStagingNumber;

      /** Start time in seconds from staging start, or an instant reference such as `{ type: "instant", id: "read/end" }`. */
      readonly start: IAutoMovieStagingNumber | IAutoMovieInstantReference;

      /**
       * Turn duration in seconds.
       *
       * @exclusiveMinimum 0
       */
      readonly duration: IAutoMovieStagingNumber;
    }

    /** One constant rate over the entire turn. */
    export interface IConstant extends IBase {
      /** Without a ramp. */
      readonly ramp?: undefined;

      /** Without a ramp that it could limit. */
      readonly rampShare?: undefined;
    }

    /** A turn that leaves rest and comes back to it. */
    export interface IRamped extends IBase {
      /**
       * Seconds to join the straight turn from rest at each end, limited by
       * `rampShare`.
       *
       * @exclusiveMinimum 0
       */
      readonly ramp: IAutoMovieStagingNumber;

      /**
       * Greatest share of the duration available to each ramp. The two ramps
       * leave the rest of the turn at a constant rate.
       *
       * @exclusiveMinimum 0
       * @exclusiveMaximum 0.5
       */
      readonly rampShare: number;
    }
  }

  /**
   * Drive one exposed control from `from` to `to` over `[begin, end)`.
   *
   * The turn follows the signed line between the two values. State a ramp to
   * start and finish at rest when adjoining turns reverse direction.
   *
   * Publishes scoped `begin` and `end` instants under `input.id` so later turns and
   * attachment intervals can reference `${input.id}/begin` and `${input.id}/end`.
   */
  export function turn(input: ITurn): IAutoMovieStagingGroup {
    return turnControl(input);
  }

  /** A timed port-to-port attachment and release interval between two staged bodies. */
  export interface IAttach {
    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Supporting body and its outgoing port (`"support"` or `"both"`). */
    readonly support: IAutoMoviePartAttachment.IEndpoint;

    /** Carried body and its incoming port (`"base"` or `"both"`). */
    readonly base: IAutoMoviePartAttachment.IEndpoint;

    /** Moment at which attachment begins (included in `[from, to)`). */
    readonly from: IAutoMovieInstantReference;

    /** Moment at which the carried body releases (excluded from `[from, to)`), or `null` to stay attached until staging end. */
    readonly to: IAutoMovieInstantReference | null;
  }

  /**
   * Declare a serializable half-open `[from, to)` attachment interval carrying `base` on `support`.
   */
  export function attach(input: IAttach): IAutoMoviePartAttachment {
    return attachPart(input);
  }
}
