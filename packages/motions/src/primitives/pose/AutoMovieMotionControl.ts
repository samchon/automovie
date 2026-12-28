import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMoviePartAttachment,
  IAutoMovieStagingGroup,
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
  export interface ITurn {
    /** Group id scoping the published `begin` and `end` instants, without a slash. */
    readonly id: string;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Staging body id whose exposed control turns. */
    readonly body: string;

    /** Public control name exposed by `body`. */
    readonly control: string;

    /** Starting control value in unwrapped degrees. */
    readonly from: number;

    /** Ending control value in unwrapped degrees. */
    readonly to: number;

    /** Start time in seconds from staging start, or an instant reference such as `{ type: "instant", id: "read/end" }`. */
    readonly start: number | IAutoMovieInstantReference;

    /**
     * Turn duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;
  }

  /**
   * Drive one exposed control from `from` to `to` over `[begin, end)`.
   *
   * The central span follows the signed line between the two values. The control
   * starts and finishes at rest so two turns can reverse at their shared instant.
   * Each end joins the line over 0.1 seconds or a quarter of the duration, whichever is shorter.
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
