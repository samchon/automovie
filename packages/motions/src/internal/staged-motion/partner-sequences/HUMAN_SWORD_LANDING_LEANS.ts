/*
 * Where a cut lands (`HumanSword.cut`): the hand frame that puts the blade's
 * landing part on the target with the edge leading along the travel.
 *
 * The edge must lead, so the blade's lean back toward where the cut came from
 * and its turn about the travel are the only freedoms: the blade lies square to
 * the travel whichever way it is turned about it. Of the poses those give, the
 * arm's fit chooses (`prepareStrikingChosenRoll`): the blade on the line to the
 * target first, in the leans' order, then the turned ones least strained first
 * (`prepareStrikingRollStrain`).
 *
 * What the row fixes: the blade leans back toward where the cut came from by
 * 0.35, 0.7, 0.1 and 1 of the line to the target, tried in that order
 * (`LEANS`), then turns about the travel by 15, -15, 30, -30, 45 and -45
 * degrees (`TURNS`); the steps of the search are 0.25 of the line, 15, 30 and
 * 10 degrees. All are provisional search resolutions. The row fixes no
 * duration: a cut's duration is the sword timing model's, the edge at 6 to 10
 * m/s by skill (`IAutoMovieMotionHumanSword`).
 */
/**
 * The leans of a cut's blade at contact that are tried, back toward where the
 * cut came from as a share of the line to the target (provisional).
 */
export const HUMAN_SWORD_LANDING_LEANS: readonly number[] = [0.35, 0.7, 0.1, 1];
