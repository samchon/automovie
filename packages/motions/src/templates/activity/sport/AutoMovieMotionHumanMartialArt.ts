import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { playMartialArt } from "../../../internal/martial-forms/playMartialArt";

/** Solo martial-art forms and screen resets from a quiet standing pose. */
export namespace AutoMovieMotionHumanMartialArt {
  /**
   * Perform a martial-art form.
   *
   * One foot steps into the stance by `ready`, the arms take the form's places
   * over it, and the foot steps back from `relax`.
   *
   * - `horseStance` stands two shoulder widths wide with the hips sunk a fifth of
   *   the thigh, for `hold` seconds.
   * - `chokuZuki` alternates `count` straight punches from that stance, the right
   *   hand first. Each fist drives from its chamber to the midline while the
   *   other draws back. A punch extends in 0.2 s and stays 0.2 s, inside the 400
   *   ms a choku-zuki takes (VencesBrito et al. 2011).
   * - `taiChiPush` pushes both palms out over a bow stance as the weight moves
   *   forward, then draws them back, slowly and continuously (Wu and Hitt 2005).
   * - `frontStance` stands forward over the `lead` foot with both fists chambered.
   * - The linked phrases and resets carry their style's guard or arm path through
   *   two weight shifts. The two movement families follow a Shotokan stepping
   *   study and a tai chi push case study.
   *
   * Skill and the take vary each form's depth, timing and size. A stand or
   * another martial art can cut in from `relax`.
   *
   * @param context The performer, the kind, the count, the hold and the leading
   *   foot.
   * @returns The form with the events `ready` and `relax`.
   * @see https://pubmed.ncbi.nlm.nih.gov/34269821/
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC1724683/
   * @mechanics delegated
   */
  export function martialArt(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playMartialArt(context);
  }
}
