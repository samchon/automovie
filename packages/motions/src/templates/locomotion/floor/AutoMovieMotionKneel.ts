import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { PASSAGE } from "../../../internal/statement/PASSAGE";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { armBends } from "../../../internal/whole-body/armBends";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { kneelWays } from "../../../internal/whole-body/kneelWays";
import { stanceOf } from "../../../internal/whole-body/stanceOf";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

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

    /** The level ground that bears the body, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;

    /** Initial stand before the body moves. */
    readonly still: AutoMovieMotionWhen;
  }

  /** Seconds of the shifts of weight in an unhurried kneel, to spread into `seconds`. */
  export const SHIFTS = { load: 0.3, follows: 0.2, rest: 0.4 } as const satisfies Pick<kneelWays.IKneel["seconds"], "load" | "follows" | "rest">;

  /** Step back, passing heights and weight between the feet of an unhurried kneel. Chosen, not measured. */
  export const FORM: Readonly<Record<keyof kneelWays.IForm, number>> = kneelWays.FORM;

  /** A crouch. */
  export interface ICrouch extends IWho, kneelWays.ICrouch {}

  /** A kneel. */
  export interface IKneel extends IWho, kneelWays.IKneel {}

  /**
   * Crouch.
   *
   * @returns The act with `begin`, `still`, `lowest` and `end`. A hold other than literal zero adds
   *   `kept`. A rise adds `stood`.
   */
  export function crouch(
    { low, braced, seconds, ...who }: ICrouch,
  ): IAutoMovieStagingGroup {
    return goes(who, braced, ({ crouch: way }) => way({ low, braced, seconds }));
  }

  /**
   * Kneel.
   *
   * @returns The first knee bears at `down` after the step from `load` through `out` to `back`.
   *   A second knee bears at `second`. A hold other than literal zero adds `kept` after `settled`.
   *   On rising, the return step runs from `up` through `returns` to `home` before `rest`.
   */
  export function kneel(
    { side, on, leans, form, braced, seconds, rises, ...who }: IKneel,
  ): IAutoMovieStagingGroup {
    return goes(who, braced, ({ kneel: way }) =>
      way({ side, on, leans, form, braced, seconds, rises }),
    );
  }

  function goes(
    { body, ground: deck, still, ...start }: IWho,
    braced: boolean,
    write: (ways: ReturnType<typeof kneelWays>) => kneelWays.IWay,
  ): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = PASSAGE.at("begin");
    const ground = sharedFrame("@Passage/ground", deck);
    const standing = { body, stood, supportFrame: ground };
    const { positions, contacts, balanced } = write(
      kneelWays({ body, stood, ground }),
    );
    const beats = beatsOf(standing, positions);
    return AutoMovieMotionPassage.course({
      ...start,
      contacts,
      balanced,
      // It stands until `still`. The way down states joints, so without this the hips would sink from the begin on.
      beats: [
        beat("still", still, { ...stanceOf(standing, { hips: {} }), sets: "begin" }),
        ...(braced ? beats : beats.map((position, index) => ({
          ...position,
          bends: [
            ...(position.bends ?? []),
            ...SIDES.flatMap((side) => armBends({ body, side }, positions[index]!.arms)),
          ],
        }))),
      ],
    });
  }
}
