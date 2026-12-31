import type {
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieFrameHeld,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRotation,
} from "@automovie/interface";

import { at } from "../internal/statement/at";
import * as facingModule from "../internal/statement/facing";
import * as heldModule from "../internal/statement/held";
import { keptFrom } from "../internal/statement/keptFrom";
import { onPart } from "../internal/statement/onPart";
import { shifted } from "../internal/statement/shifted";
import { turnedBy } from "../internal/statement/turnedBy";
import type { IAutoMovieMotionBody } from "./IAutoMovieMotionBody";

/**
 * The places and moments that acts refer to: a site of a body, a frame beside another one, a
 * frame as it stood, and a moment of an act.
 *
 * Each function returns a reference that the staging resolves, so it holds for every body and
 * follows what it names.
 */
export namespace AutoMovieMotionFrame {
  /**
   * A link or a site of a body, or its root.
   *
   * The `+Y` of a site points out of the surface.
   *
   * @param body The person or the thing.
   * @param site Its link or site. Absent, its root.
   */
  export function on(body: IAutoMovieMotionBody, site?: string): IAutoMovieFrameBody {
    return onPart(body, site);
  }

  /**
   * A frame beside another one, such as a footprint on a floor.
   *
   * @param frame The other one.
   * @param shift Metres along its axes. An absent axis is 0.
   * @param rotation Its axes seen from the other one, such as `turned("y", 90)`. Absent, the same axes.
   */
  export function beside(
    frame: IAutoMovieFrameReference,
    shift?: IAutoMovieFrameOffset.IShift,
    rotation?: IAutoMovieStagingRotation,
  ): IAutoMovieFrameOffset {
    return shifted(frame, shift, rotation);
  }

  /** Axes turned about one of their own, degrees by the right-hand rule. */
  export function turned(
    axis: "x" | "y" | "z",
    degrees: IAutoMovieStagingNumber,
  ): IAutoMovieStagingRotation {
    return turnedBy(axis, degrees);
  }

  /**
   * A site seen from inside its body, which a hold of two surfaces needs.
   *
   * The outward normals of two sites that touch oppose each other. After half a turn about `+Z` one
   * of them agrees with the other.
   */
  export function facing(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
    return facingModule.facing(site);
  }

  /** A frame as it stands in the world at a moment. It stays there. */
  export function held(
    frame: IAutoMovieFrameReference,
    moment: IAutoMovieInstantReference,
  ): IAutoMovieFrameHeld {
    return heldModule.held(frame, moment);
  }

  /**
   * A moment of an act, such as `picks/lifts`.
   *
   * @param id The act and the moment that it states.
   * @param offset Seconds after it, negative for before it. Absent, the moment itself.
   */
  export function moment(
    id: string,
    offset?: IAutoMovieInstantNamed["offset"],
  ): IAutoMovieInstantNamed {
    return at(id, offset);
  }

  /** Every direction of a hold stays as it is at a moment, such as that of a foot that already stands. */
  export function kept(moment: IAutoMovieInstantReference): Required<IAutoMovieDirections> {
    return keptFrom(moment);
  }
}
