/*
 * The arm a held vessel is brought to the lips with, read as a person drinks:
 * the arm the resolver fits for a goal, read on its displayed bones, and
 * whether it holds the posture of drinking from a glass, its shoulder flexed
 * and abducted within the range healthy drinkers use (Alt Murphy, Sunnerhagen,
 * Johnels and Willén 2006, J NeuroEng Rehabil 3:18, Table 2, twenty healthy
 * controls; the table of Murphy, Willén and Sunnerhagen 2011, Neurorehabil
 * Neural Repair 25:71, was not read), and the hand's attitude on the way there.
 * `AutoMovieMotionHumanTouchUpright` searches a vessel's facing and
 * `AutoMovieMotionHumanTouchDrink` its lean by it, and the touch stroke carries
 * a held vessel by its attitude.
 */

/**
 * The most the shoulder is flexed while the vessel is at the face, degrees:
 * the healthy drinkers' greatest flexion in the drinking phase, 53.5 ± 7.0
 * (Alt Murphy et al. 2006, Table 2), plus two standard deviations, the range
 * about 95 % of a normal population lies within.
 */
export const HUMAN_DRINKING_ARM_FLEXION: number = 53.5 + 2 * 7.0;
