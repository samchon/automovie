import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { SPREADS } from "../../../internal/whole-body/SPREADS";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { kneelWays } from "../../../internal/whole-body/kneelWays";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * A body that stands crouches, or kneels on one knee, on both or back over the heels, and stands up
 * again where that is asked for.
 *
 * A genuflection, a proposal, a squat before a low thing and a fall onto the knees are these two.
 */
export namespace AutoMovieMotionKneel {
  /** Who, and on what. */
  export interface IWho extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. Between both soles as they stand when absent. */
    readonly ground?: IAutoMovieFrameReference;
  }

  /** A crouch. */
  export interface ICrouch extends IWho, kneelWays.ICrouch {}

  /** A kneel. */
  export interface IKneel extends IWho, kneelWays.IKneel {}

  /**
   * Crouch.
   *
   * @returns The act with the moments `begin`, `still`, `lowest`, `kept` where the body rests, `stood`
   *   where it rises, and `end`.
   */
  export function crouch({ low, braced, seconds, ...who }: ICrouch): IAutoMovieStagingGroup {
    return goes(who, ({ crouch: way }) => way({ low, seconds, ...(braced === undefined ? {} : { braced }) }));
  }

  /**
   * Kneel.
   *
   * @returns The act with the moments `begin`, `still`, `down`, at which the first knee bears, `second`,
   *   at which the other one does, `settled`, `kept` where the body rests, `up` and `rest` where it
   *   rises, and `end`.
   */
  export function kneel({ side, on, leans, braced, seconds, rises, ...who }: IKneel): IAutoMovieStagingGroup {
    return goes(who, ({ kneel: way }) => way({
      side, on, seconds, ...(leans === undefined ? {} : { leans }), ...(braced === undefined ? {} : { braced }), ...(rises === undefined ? {} : { rises }),
    }));
  }

  function goes({ body, ground, ...start }: IWho, write: (ways: ReturnType<typeof kneelWays>) => kneelWays.IWay): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = start.from;
    const { positions, contacts, balanced } = write(kneelWays({ body, stood, ground: ground ?? underFeet(body, stood) }));
    return AutoMovieMotionPassage.course({
      ...start, contacts, balanced,
      beats: [beat("still", 0.3), ...beatsOf({ body, stood }, positions.map(({ meets = [], feet = [], ...position }) => ({
        ...position, feet: [...feet, ...meets.map(([end, target]) => ({ frame: onPart(body, end), in: target, place: ORIGIN, spread: SPREADS.laid }))],
      })))],
    });
  }
}
