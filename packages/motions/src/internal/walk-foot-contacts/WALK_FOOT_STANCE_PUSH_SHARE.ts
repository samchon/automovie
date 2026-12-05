/**
 * The share of a stance the forefoot rocker takes, from the heel's rise to
 * toe-off: in Perry's phases the heel rises as terminal stance begins, at 30
 * % of the gait cycle, and the toes leave at 60 %, the end of pre-swing, so
 * the rocker takes `(60 - 30) / 60` of the stance (Perry and Burnfield, Gait
 * Analysis, phases of gait, read through Perry-based terminology summaries).
 */
export const WALK_FOOT_STANCE_PUSH_SHARE: number = (60 - 30) / 60;
