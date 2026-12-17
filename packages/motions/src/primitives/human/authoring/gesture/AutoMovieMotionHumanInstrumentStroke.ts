import type { IAutoMovieMotionHumanInstrumentStroke } from "@automovie/interface";

import { declareHumanBowHair } from "../../../../internal/bowed-string-motion/declareHumanBowHair";
import { declareHumanBeatFigure } from "../../../../internal/conducting/declareHumanBeatFigure";
import { declareHumanStickStroke } from "../../../../internal/percussion-strokes/declareHumanStickStroke";

/** Declares strokes of a held baton, bow or stick. */
export namespace AutoMovieMotionHumanInstrumentStroke {
  /**
   * Beat a metered figure with a baton's tip in the performer's frontal plane.
   *
   * The returned clock names each ictus `beat.1` onward. The tip leaves its
   * entry, meets every ictus on its beat, rebounds halfway to the next and
   * returns. A cue track must leave a positive opening, and its last interval
   * times the recovery. Figure size and rebound are provisional.
   *
   * @param props The baton, the bar's ictuses and the beats.
   * @returns The clock and the operation of the holding arm.
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/tempo.py#L791-L810 for quarter-note timing.
   */
  export function beatFigure(
    props: IAutoMovieMotionHumanInstrumentStroke.IBeatFigure,
  ): ReturnType<typeof declareHumanBeatFigure> {
    return declareHumanBeatFigure(props);
  }

  /**
   * Draw a right-hand bow stroke whose hair crosses one sounding point.
   *
   * The frog's +Z must point toward the tip. Name the phases `ready` (clear of
   * the string), `contact` and `lift`. The hair is clear again at `end`.
   *
   * @param props The bow, the string, the sounding point and the hair it takes.
   * @returns The operation.
   * @see https://doi.org/10.3813/AAA.918314
   */
  export function bowHair(
    props: IAutoMovieMotionHumanInstrumentStroke.IBowHair,
  ): ReturnType<typeof declareHumanBowHair> {
    return declareHumanBowHair(props);
  }

  /**
   * Strike a level surface with a held stick and return to the entry pose.
   *
   * The returned clock raises the face to `height`, meets the surface at
   * `contact1` and revisits the raised place at `recover`. Compose it with the
   * stick's custody.
   *
   * @param props The stick, its hand, the surface and the raised height.
   * @returns The clock and the arm's operation.
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   */
  export function stickStroke(
    props: IAutoMovieMotionHumanInstrumentStroke.IStickStroke,
  ): ReturnType<typeof declareHumanStickStroke> {
    return declareHumanStickStroke(props);
  }
}
