import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanRelease,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanLetGo } from "../../../internal/prop-custody/prepareHumanLetGo";
import { prepareHumanLoadPress } from "../../../internal/push-pull/prepareHumanLoadPress";
import { prepareHumanLoadTravel } from "../../../internal/push-pull/prepareHumanLoadTravel";

/**
 * A person releasing, moving or pressing a prop with their hands.
 */
export namespace AutoMovieMotionHumanPropActs {
  /**
   * Open a hand on what it holds.
   *
   * The prop leaves at `open` with the hand's own velocity, so a drop from a
   * still hand falls and one from a moving carrier carries its speed. A prop
   * that rests on something the hand held back, such as an arrow on a drawn
   * string, is loosed along its line at the launcher's speed plus the hand's
   * velocity.
   *
   * It is performed over a carrier and claims only that hand.
   *
   * Events: `open`, decisive.
   *
   * @param context The occurrence, with the hand, prop or launch bound.
   * @returns The prepared release, or findings for a hand that holds nothing.
   * @mechanics delegated
   */
  export function release(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanLetGo(context);
  }

  /**
   * Move a load by its two handles or press it in place with open palms.
   *
   * The hands take the handles where the load stands and walk it to `to`. The
   * declared level is the resistance Lett and McGill (2006) measured it as
   * (`light` 45.5 N, `moderate` 222.5 N, `heavy` 400.5 N). It sets the trunk's
   * lean and the walk's pace. A pull walks backward facing the load, and a drag
   * walks forward with both handles behind the hips. In place, the open palms
   * bear on the faces the force acts against, while both feet stay planted.
   *
   * Events: `roll` at the start of travel and the decisive `release` at its
   * end, or the decisive `press` as the stationary pressure starts and
   * `release` as it ends. Cuts to standing or walking open at `release`.
   *
   * @param context The standing entry, the load and its named sites, plus the
   *   destination for travel or the dwell for stationary pressure.
   * @returns The prepared travel or press.
   * @mechanics delegated
   */
  export function pushPull(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { params }: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IParams> =
      context;
    return params.moves === false
      ? prepareHumanLoadPress({ ...context, params })
      : prepareHumanLoadTravel({ ...context, params });
  }
}
