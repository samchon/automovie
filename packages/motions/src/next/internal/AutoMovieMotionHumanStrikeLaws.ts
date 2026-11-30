import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { martialArt as martialArtLaw } from "../../sport/internal/martialArt";
import { closeStrike as closeStrikeLaw } from "../../striking/internal/closeStrike";
import { footStrike as footStrikeLaw } from "../../striking/internal/footStrike";
import { kick as kickLaw } from "../../striking/internal/kick";
import { knee as kneeLaw } from "../../striking/internal/knee";
import { punch as punchLaw } from "../../striking/internal/punch";
import { step as stepLaw } from "../../striking/internal/step";

/*
 * The strike family's laws, each the shipped function under its family name
 * (`AutoMovieMotionHumanStrike`), with its own comment.
 */
export namespace AutoMovieMotionHumanStrikeLaws {
  /*
   * A punch: the fist's knuckles brought onto the target along a measured path
   * and returned to the guard, with the trunk turning and the feet stepping or
   * pivoting to carry the shoulder.
   *
   * The hand's surface is driven onto the target and back to the guard by
   * `AutoMovieMotionHumanWeapon.strike`, landing at 0.78 of its peak speed (Liu
   * et al. 2022); a punch at a person stops on the first surface of the struck
   * body it meets, so a guard on the line is struck instead of the face it
   * covers. The other glove keeps the guard (`AutoMovieMotionHumanGuard.hold`).
   *
   * Techniques (IBA coaching manual pp. 42 to 45): `straight` lands nearly
   * extended along the line; `hook` with the forearm level and the elbow out;
   * `uppercut` rising with the elbow tucked; the close hand strikes land the
   * palm's heel, the back of the fist or its little-finger edge. A rear-hand
   * punch turns the trunk through twice the stance's turn to bring the rear
   * shoulder forward and pivots the rear foot on its ball; a lead hook turns
   * the other way by the stance's turn. Out of the arm's reach, the lead foot
   * steps in by what the arm lacks, up to the stance's length, and the rear
   * foot drags from mid-delivery to mid-return (the IBA stepping jab).
   *
   * Timing (`STRIKING_RANGES`, read at the performer's skill): a lone punch
   * takes the cross's 0.310 s at elite skill (Cheraghi et al. 2014) scaled by
   * its own way to the target over the rear hand's, so a jab is faster; a
   * punch that follows another punch's contact keeps the combination
   * intervals, 0.35 s between alternating hands and 0.45 s for the same hand
   * (Piorkowski et al. 2011), counted from that contact. The return to the
   * guard takes one alternating interval at elite skill. A feint shows a share
   * of the delivery without contact.
   */
  export const punch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPunch.IParams> =
    punchLaw;

  /*
   * A kick: the round kick's lower shin or the push kick's ball of the foot
   * brought onto the target, through a chamber, and recoiled to the replant.
   *
   * Effector goals, not keyed angles: the ankle travels on superposed
   * minimum-jerk units from its plant through the chamber to the contact and
   * back through a re-chamber, the knee's bend hint and the foot's rotation
   * riding along, and the engine's limb fit solves the leg. The contact is
   * decided on the fitted figure (KickGeometry): the two-segment solve
   * (StrikingReach) puts the lower shin (seven tenths of the way from
   * the knee) or the ball of the foot on the target point with the knee between
   * 5 and 40 degrees of flexion (35 for the push kick), and the body's carriage
   * (KickCarriage) leans the least that lets the fitted leg hold that
   * solve inside the hip's range of motion. A target nearer than the band is
   * met higher up the shin, as a jammed kick lands; one beyond it, after a
   * step-up of the support foot by up to half a stance, is missed at the fitted
   * leg's own reach. The chamber is the contact's leg with the knee folded
   * (KickChamber).
   *
   * Both gloves keep their guard (the kick-guard decision of the kickboxing
   * research).
   *
   * Timing (Gavagan and Sayers 2017): preparation 0.074 s, chamber 14 % and
   * extension 11 % of the 1.02 s execution, recoil 0.65 s; the round kick lands
   * at 0.55 of its peak foot speed. Skill scales chamber and recoil by 1.4 to 1
   * and the strike phase by 1.06 to 1, and the chamber's fold and the pelvis's
   * turn by its range share (StrikingSkill). Every phase applies to low,
   * body and high kicks alike, an approximation the source states (it timed
   * head kicks).
   *
   * A round kick may be redirected before its chamber key into another round
   * kick (KickRedirect).
   */
  export import kick = kickLaw;

  /*
   * A knee strike: the knee driven up and forward onto the target while the
   * hands hold the opponent's head or neck (the clinch) or stay at the guard.
   *
   * The knee is the weapon, and the thigh carries it on a circle about the hip
   * (KneeReach). The hips square to the thigh's heading, the support
   * foot pivoting on its ball with them; the pelvis travels along the line
   * until the knee's front is on the target, lowered as far as the planted
   * support leg needs to keep its foot, and the knee is solved from the hip
   * that carriage leaves it. A target outside the thigh's range or the pelvis's
   * travel is the declared miss at maximum reach (`short`), and one closer than
   * the hips can withdraw is `jammed`: the knee lands where it first meets the
   * body.
   *
   * The knee is lifted, then the hips are driven in
   * (KneeForm.LIFT_SHARE): the thigh swings about the hip from where the
   * stance had it to its solved elevation on an early clock, the pelvis travels
   * on a late one, and the way back mirrors it. The shank folds under the knee
   * and the toes point down along it (KneeForm.FLEXION,
   * KneeForm.PLANTAR), so the foot trails behind the knee instead of
   * leading it into the opponent's legs. The trunk leans back slightly to keep
   * the centre of mass over the pivoting support foot.
   *
   * The thigh, shank and foot are contact capsules on the shown leg
   * (StrikingWeapon); first contact stops the knee for its dwell, then
   * it gives way before the met body (StrikingRide) and retraces its
   * approach.
   *
   * Timing (kickboxing research): the knee rises through the round kick's
   * chamber only, so it lands at the chamber key (preparation 0.074 s plus 14 %
   * of the 1.02 s execution) and recoils over the kick's 0.65 s; skill scales
   * them like the kick's. With a person target, the hands reach either side of
   * the other's nape for the clinch; GLORY allows one knee per clinch, which
   * the kickboxing rules check.
   */
  export import knee = kneeLaw;

  /*
   * The close strikes (`IAutoMovieMotionHumanCloseStrike`): an elbow, a
   * spinning elbow or backfist, or a headbutt, out to the target on the punch's
   * measured delivery and back to the guard over its hand recovery.
   *
   * An elbow drives the elbow onto the target with the forearm folded behind
   * it (`AutoMovieMotionHumanWeapon.strike`), the trunk turning the striking
   * shoulder forward and the rear foot pivoting on its ball. A spin turns the
   * stance a whole turn on the lead foot's ball (`AutoMovieMotionHumanStep.shuffle`)
   * while the striking arm keeps its guard, and strikes in the spin's last
   * third. A headbutt leans the trunk until the head is on the target; with a
   * person target both palms take either side of the partner's neck by half
   * the delivery and hold it through 0.4 of the recovery, as a clinch holds.
   */
  export const closeStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCloseStrike.IParams> =
    closeStrikeLaw;

  /*
   * The foot strikes (`IAutoMovieMotionHumanFootStrike`): the heel or the sole
   * driven onto the target through a chamber, the knee folded, and recoiled to
   * the stance (`AutoMovieMotionHumanWeapon.strike`), meeting the target at
   * 0.82 of the extension, after its peak speed (Wasik 2011). A side kick turns
   * the body a quarter turn on the support ball, a back kick a half turn, and a
   * spin a whole turn first, the kicking leg free; a jump flies a ballistic arc
   * centred on the contact. Both gloves keep the guard.
   */
  export const footStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFootStrike.IParams> =
    footStrikeLaw;

  /*
   * Fighting-stance footwork: steps that keep the stance, the foot on the side
   * of travel moving first and the other following to restore the stance
   * without crossing (IBA coaching manual pp. 36 to 39: forward, the lead foot
   * then the rear; back, the rear then the lead; sideways, the near foot then
   * the far).
   *
   * Each step moves the whole stance by its length along its line from the
   * rear foot to the lead (`AutoMovieMotionHumanStep.shuffle`): the first foot
   * swings in the first half of the step and the second follows in the second,
   * once the first has landed, each on a minimum-jerk path lifted clear of the
   * floor, while the root follows the mean of the two feet and the gloves keep
   * the guard (`AutoMovieMotionHumanGuard.hold`). The step length defaults to
   * `step.stanceShare` of the stance the performer stands in and the step
   * period to `step.period`, about three steps a second, inside the 2 to 3.5
   * steps a second of the ring-movement reading. A turn in place pivots on the
   * lead foot's ball, and a changed lead lands the last step mirrored.
   *
   * An interrupted step's airborne foot lands first.
   */
  export const step: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStep.IParams> =
    stepLaw;

  /*
   * Martial-art forms other than kickboxing: the karate horse stance
   * (kiba-dachi), alternating straight punches from it (choku-zuki) and the tai
   * chi push in a bow stance.
   *
   * - Horse stance: the left foot steps out until the feet stand two shoulder
   *   widths apart (provisional) and the hips sink a fifth of the thigh
   *   (provisional), held, and the foot steps back.
   * - Choku-zuki: each fist leaves a waist-high chamber outside the live shoulder
   *   and passes around the flank before reaching the midline at chest height.
   *   The other fist returns to its chamber (hikite). Upper-arm and forearm
   *   radii provide provisional clearance for the tucked elbow as it turns.
   *   Each punch extends in 0.2 s and stays 0.2 s, inside the 400 ms a
   *   choku-zuki takes (VencesBrito et al. 2011); the hands alternate.
   * - Tai chi push: the lead foot steps ahead 0.35 statures (provisional) over 3
   *   s as the hips come half the step forward and sink until both legs reach
   *   their feet; over 3 s more the weight shifts to six tenths of the step as
   *   the palms push from before the chest to an arm's reach ahead, then shifts
   *   back over 3 s, and the foot returns over 3 s: the slow, continuous form
   *   of tai chi (Wu and Hitt 2005).
   *
   * The karate and tai chi stance phrases link their own support transfers and
   * arm carriage on a single clock. The taekwondo and Muay Thai solo resets
   * share that support and recovery clock under their styles' low and high
   * guards. Their distinct pelvis paths and guard sites are authored blocking
   * for screen animation.
   */
  export import martialArt = martialArtLaw;
}
