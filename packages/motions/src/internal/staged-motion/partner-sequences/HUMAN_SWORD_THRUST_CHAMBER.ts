/*
 * The thrust of blade work: the point driven straight onto the target, from
 * where the fencer stands or carried by a step or a lunge, then recovered.
 *
 * A thrust states where the point goes and about which way the blade runs; the
 * blade's turn about its own line, and a lean of that line inside
 * `HumanSword.CONE`, are the ones the arm holds best with the blade as the hand
 * took it (`prepareStrikingRollHand`). The attack lasts as a minimum-jerk unit
 * arrested at its peak, at the sword's cited peak speed in a lunge
 * (`HumanSword.SPEED`). Parameters, the advance and the parried outcome are
 * `HumanSword`'s.
 *
 * What the row fixes: the point lands at the decisive instant (`stroke`) on a
 * line that may leave the shoulder-to-target line by at most 40 degrees
 * (`HumanSword.CONE`); the chamber holds the upper arm 25 degrees out from the
 * trunk (`CHAMBER`); a target nearer than 0.3 of the arm from the shoulder in a
 * pose the arm cannot hold is refused (`NEAR`); a target beyond 0.9 of the arm
 * less the blade takes an advance (`HumanSword.REACH`). The duration is the
 * sword timing model's (`IAutoMovieMotionHumanSword`): 1.875 times the path
 * over a point speed of 2.6 m/s at novice to 3.2 m/s at elite, so a 0.8 m
 * thrust takes 0.47 s at elite. The row fixes no duration of its own; all its
 * values are provisional but the speeds. A thrust states no edge, so its path
 * admits every turn of the blade about the stroke's line through the target,
 * and the arm planner chooses one (`IAutoMovieMotionHumanStrikingBlade.IFamily`);
 * where none is admitted, the least-strained roll's refusal stands.
 */
/**
 * The chamber's upper arm held out from the trunk, degrees of abduction from
 * hanging, so its girth clears the trunk's (provisional).
 */
export const HUMAN_SWORD_THRUST_CHAMBER: number = 25;
