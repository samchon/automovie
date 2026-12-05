import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/*
 * Bound sporting strokes for baseball, cricket, tennis, golf, pool and
 * volleyball. A row uses the implement's named contact, or the bare palm for
 * volleyball, with the ball participating in the shared prop timeline. Studies
 * inform the distinction between full swings and short smooth strokes: Welch et
 * al. 1995 (PMID 8580946), Stuelcken et al. 2005 (PMID 15807374), Walsh et al.
 * 2024 (ISBS 42.265), Robbins et al. 2025 (doi:10.3390/bioengineering12010069)
 * and Haar et al. 2020 (doi:10.1038/s41598-020-76805-9). Neutral lengths,
 * angles and timing in this first pass are provisional. Stance and approach are
 * composed separately.
 */
/**
 * A two-handed level bat swing through a pitch.
 */
export const humanPrecisionSportBaseballHit: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["baseballHit"]
> = createPrecisionSportStroke(
  "baseballHit",
  PRECISION_STROKE_FORMS.baseballHit,
);
