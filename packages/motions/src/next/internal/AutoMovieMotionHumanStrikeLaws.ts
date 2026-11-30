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
   * The shin's point seven tenths of the way from the knee, or the ball of the
   * foot, is driven onto the target through a chamber, the knee raised before
   * the hips (`AutoMovieMotionHumanWeapon.strike`); a round kick turns the
   * support foot out on its ball and raises its heel. Both gloves keep their
   * guard (the kick-guard decision of the kickboxing research).
   *
   * Timing (Gavagan and Sayers 2017, `STRIKING_RANGES`): preparation 0.074 s,
   * chamber 14 % and extension 11 % of the 1.02 s execution, recoil 0.65 s,
   * each read at the performer's skill; the round kick lands at 0.55 of its
   * peak foot speed and the push kick at 0.8. A round kick may be redirected
   * before its chamber key into another round kick, which lands at what is
   * left of the first's delivery.
   */
  export const kick: typeof kickLaw = kickLaw;

  /*
   * A knee strike: the knee driven up and forward onto the target while the
   * hands hold the opponent's head or neck (the clinch) or stay at the guard.
   *
   * The knee is driven onto the target with the shank folded under it
   * (`AutoMovieMotionHumanWeapon.strike`), stopping on the first surface it
   * meets at a person; the trunk leans back over the support foot and the
   * support heel rises.
   *
   * Timing (kickboxing research): the knee rises through the round kick's
   * chamber only, so it lands at the chamber key (preparation 0.074 s plus 14 %
   * of the 1.02 s execution) and recoils over the kick's 0.65 s; skill scales
   * them like the kick's. With a person target, the hands reach either side of
   * the other's nape for the clinch; GLORY allows one knee per clinch, which
   * the kickboxing rules check.
   */
  export const knee: typeof kneeLaw = kneeLaw;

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
