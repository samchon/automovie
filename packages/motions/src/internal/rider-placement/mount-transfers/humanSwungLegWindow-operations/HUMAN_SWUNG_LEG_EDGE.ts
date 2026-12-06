import { AutoMovieEngineRomTolerance } from "@automovie/engine";

/*
 * The frame grid a swing is scanned on, seconds: the display leg chain's
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */

/**
 * How near a bound a fitted angle reads as pinned there, degrees: a tenth of
 * a degree, ten times the range table's own tolerance (`AutoMovieEngineRomTolerance`), so a
 * fit projected onto a bound is caught.
 */
export const HUMAN_SWUNG_LEG_EDGE: number = 10 * AutoMovieEngineRomTolerance;
