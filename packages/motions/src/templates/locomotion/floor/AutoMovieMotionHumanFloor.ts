import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanTurnOver,
  IAutoMovieResult,
} from "@automovie/interface";

import { floorCrabWalk } from "../../../internal/floor/floorCrabWalk";
import { floorCrawl } from "../../../internal/floor/floorCrawl";
import { floorCrawlDown } from "../../../internal/floor/floorCrawlDown";
import { floorGetUp } from "../../../internal/floor/floorGetUp";
import { floorLieDown } from "../../../internal/floor/floorLieDown";
import { floorLieOnSurface } from "../../../internal/floor/floorLieOnSurface";
import { floorLogRoll } from "../../../internal/floor/floorLogRoll";
import { floorRoll } from "../../../internal/floor/floorRoll";
import { floorTurnOver } from "../../../internal/floor/floorTurnOver";

/**
 * Going down to the floor, moving over it, lying on a surface and rising. Play
 * each template with `AutoMovieMotionHumanChain.play`.
 */
export namespace AutoMovieMotionHumanFloor {
  /**
   * Roll a lying body toward a side, straight with the arms overhead.
   *
   * Give the half turns or the place the pelvis rolls to. `rolled` ends the
   * roll and `settled` opens the rest.
   *
   * @param context The lying entry, the side, and the count or the place.
   * @returns The roll, ending on the back or the front.
   */
  export function logRoll(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLogRoll>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLogRoll(context);
  }

  /**
   * Turn a lying body over where it lies.
   *
   * A turn onto the back or the front passes over the side `via` names. The
   * event of the position's name marks the arrival and `settled` the rest.
   *
   * @param context The lying entry, the position, the side passed, the surface
   *   and the hold.
   * @returns The turn, ending lying in the position.
   */
  export function turnOver(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorTurnOver(context);
  }

  /** Authored seconds for transferring from standing to hands and knees. */
  export interface ICrawlDown {
    /**
     * Positive seconds from entry until both palms plant.
     *
     * @exclusiveMinimum 0
     */
    toPalms: number;

    /**
     * Positive seconds from palm contact until the body settles.
     *
     * @exclusiveMinimum 0
     */
    settle: number;

    /** Seconds to hold the settled stance, zero when absent. */
    hold?: number;
  }

  /**
   * Lower from standing to hands and knees on level ground.
   *
   * The knees take weight before the hands plant at `palms`. The body rests on
   * all fours from `down`, where a crawl may take over. Skill, seed and tempo
   * leave the authored seconds as they are.
   *
   * @param context The standing entry and the authored descent and hold.
   * @returns The descent, ending on hands and knees.
   */
  export function crawlDown(
    context: IAutoMovieMotionHumanActionContext<ICrawlDown>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorCrawlDown(context);
  }

  /**
   * Get down and crawl along the entry heading for a whole number of cycles.
   *
   * Use `knees` for hands and knees, `bear` for hands and feet, or `inchworm`
   * to walk the hands out to a plank, draw the feet in and rise. The default is
   * three cycles on hands and knees. Each hand moves with the opposite knee or
   * foot, the pairing Patrick, Noah and Yang (2009) observed. `down` marks the
   * body on its crawling limbs.
   *
   * @param context The entry, the pattern, the count, the manner and an optional
   *   balance.
   * @returns The crawl.
   * @see https://doi.org/10.1152/jn.91125.2008
   */
  export function crawl(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorCrawl(context);
  }

  /**
   * Crawl on the hands and feet with the knees held above the floor.
   *
   * @param context The entry, the count, the manner and an optional balance.
   * @returns The crawl, ending crouched.
   */
  export function bearCrawl(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorCrawl(context, "bear");
  }

  /**
   * Walk the hands out to a plank and the feet in, then rise to standing.
   *
   * @param context The entry, the count, the manner and an optional balance.
   * @returns The walk, ending standing.
   */
  export function inchworm(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorCrawl(context, "inchworm");
  }

  /**
   * Lower to the floor and hold the chosen posture.
   *
   * To lie on the back, sit down and roll back. To lie face down, kneel, place
   * both hands and lower onto the front, the reverse of the rise VanSant
   * describes (1988, Phys Ther 68:185, doi:10.1093/ptj/68.2.185). Each stage
   * takes a provisional 1.2 s. `seatContact`, `kneeContact`, `handsDown` and
   * the position mark the arrivals, and `settled` opens the hold.
   *
   * @param context The entry and its height, the position, the hold and the
   *   manner.
   * @returns The descent, ending lying or seated.
   */
  export function lieDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieDown.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieDown(context);
  }

  /**
   * Lie down and hold the selected posture for three seconds.
   *
   * @param context The entry, the position and the manner.
   * @returns The descent, ending lying or seated.
   */
  export function lieStill(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanLieDown.IParams, "hold">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieDown(context, context.params.kind, 3);
  }

  /**
   * Sit on the floor with both legs extended and hold for three seconds.
   *
   * @param context The entry and the manner.
   * @returns The descent, ending seated.
   */
  export function sitOnFloor(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieDown(context, "sitLong", 3);
  }

  /**
   * Sit cross-legged on the floor and hold for three seconds.
   *
   * @param context The entry and the manner.
   * @returns The descent, ending seated.
   */
  export function sitCrossLegged(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieDown(context, "sitCrossed", 3);
  }

  /**
   * Sit with both legs folded to one side and hold for three seconds.
   *
   * @param context The entry and the manner.
   * @returns The descent, ending seated.
   */
  export function sitSideways(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieDown(context, "sitSide", 3);
  }

  /**
   * Crouch, tuck and roll forward, then rise.
   *
   * @param context The standing performer.
   * @returns The roll, with the events of {@link roll}.
   */
  export function forwardRoll(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorRoll(context, "forward");
  }

  /**
   * Crouch, tuck and roll backward, then rise.
   *
   * @param context The standing performer.
   * @returns The roll, with the events of {@link roll}.
   */
  export function backwardRoll(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorRoll(context, "backward");
  }

  /**
   * Rise from the floor to standing.
   *
   * Name what the body rises `from`. From the back or a seat on the floor, it
   * sits, squats and stands. With `pattern: "rotation"` it rolls onto the front
   * first. From the front it presses through both palms onto hands and knees,
   * half-kneels and stands. From kneeling or hands and knees it starts at the
   * half kneel.
   *
   * VanSant (1988, Phys Ther 68:185) describes the two patterns. Ulbrich et al.
   * (2000, J Am Geriatr Soc 48:1626) measured 2.6 s for young adults rising from
   * supine. The share of each stance is provisional. Each arrival has its event,
   * the last `standing`.
   *
   * @param context The floor entry, the pattern, the leading foot and the manner.
   * @returns The rise, ending standing.
   */
  export function getUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGetUp.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorGetUp(context);
  }

  /**
   * Roll over the back on the floor, from standing back to standing.
   *
   * The seconds of the crouch, the turn and the rise are provisional. `tucked`,
   * `over`, `rolled` and `risen` mark them.
   *
   * @param context The standing performer and the direction.
   * @returns The roll.
   */
  export function roll(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorRoll(context, context.params.direction);
  }

  /**
   * Walk chest up on the hands and feet to a place on the floor.
   *
   * `settled` marks the body on its four supports and `arrived` the place.
   *
   * @param context The place, the leading end, the backbend and the height.
   * @returns The walk.
   */
  export function crabWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorCrabWalk(context);
  }

  /**
   * Lie down on a raised surface from its edge, or sit back up.
   *
   * The body reaches the back by way of the side, as adults do. Each stage takes
   * a provisional 1.2 s. `lateral`, then `supine` or `seated`, mark the arrivals
   * and `settled` opens the hold.
   *
   * @param context The prop with its surface and edge, the position, the
   *   direction, the hold and the manner.
   * @returns The transition, ending lying or seated.
   */
  export function lieOnSurface(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return floorLieOnSurface(context);
  }
}
