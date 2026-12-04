import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideDrumStrike,
} from "@automovie/interface";
import { prepareHumanCymbalStrike } from "../internal/percussion-strokes/prepareHumanCymbalStrike";
import { prepareHumanSideDrumStrike } from "../internal/percussion-strokes/prepareHumanSideDrumStrike";

/** Single strokes on staged percussion instruments. */
export namespace AutoMovieMotionHumanPercussion {
  /**
   * Raise a held stick, touch the near edge of a mounted cymbal and rebound.
   *
   * Stage the cymbal as a stationary fixture with its `edge` level and within
   * reach. Enter holding the stick by `grip` with its `face` available. The
   * hand keeps the grip while the stick returns to its entry pose. Sync
   * `contact1` to the musical cue. The arm keys come to rest at `ready`,
   * `contact1` and `recover`.
   *
   * @param context The cymbal and stick subjects and the holding hand.
   * @returns The prepared full stroke, decisive at `contact1`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `stick` for missing
   *   custody or stick sites, or on `cymbal` for a missing fixture or level
   *   edge. The arm reach also refuses an infeasible stroke.
   * @see https://zenodo.org/records/21360429
   * @mechanics delegated
   */
  export function cymbalStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanCymbalStrike(context);
  }

  /**
   * Raise a held stick, touch the side drum's batter head and rebound.
   *
   * Stage the drum as a stationary fixture with its `head` level and within
   * reach. Enter holding the stick by `grip` with its `face` available. The
   * arm comes to rest at contact and revisits its raised key before returning
   * to entry. The grip stays closed. Sync `contact1` to the musical cue.
   *
   * @param context The drum and stick subjects and the holding hand.
   * @returns The prepared `ready`, `contact1` and `recover` keys, decisive at
   *   `contact1`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `stick` for missing
   *   custody or stick sites, or on `drum` for a missing fixture or level
   *   head. The arm reach also refuses an infeasible stroke.
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   * @mechanics delegated
   */
  export function sideDrumStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanSideDrumStrike(context);
  }
}
