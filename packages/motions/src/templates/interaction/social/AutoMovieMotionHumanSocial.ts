import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResult,
} from "@automovie/interface";

import { hug as humanHug } from "../../../internal/coupled-choreography/hug";
import { humanCoupledCarry } from "../../../internal/coupled-choreography/humanCoupledCarry";
import { humanCoupledGrappling } from "../../../internal/coupled-choreography/humanCoupledGrappling";
import { humanCoupledHelpUp } from "../../../internal/coupled-choreography/humanCoupledHelpUp";
import { humanCoupledSupportWalk } from "../../../internal/coupled-choreography/humanCoupledSupportWalk";
import { humanSocialArmWrestle } from "../../../internal/coupled-choreography/humanSocialArmWrestle";
import { humanSocialBump } from "../../../internal/coupled-choreography/humanSocialBump";
import { humanSocialCheekKiss } from "../../../internal/coupled-choreography/humanSocialCheekKiss";
import { humanSocialComfort } from "../../../internal/coupled-choreography/humanSocialComfort";
import { humanSocialFirmPress } from "../../../internal/coupled-choreography/humanSocialFirmPress";
import { humanSocialFistBump } from "../../../internal/coupled-choreography/humanSocialFistBump";
import { humanSocialFlickOff } from "../../../internal/coupled-choreography/humanSocialFlickOff";
import { humanSocialForeheadKiss } from "../../../internal/coupled-choreography/humanSocialForeheadKiss";
import { humanSocialLowFive } from "../../../internal/coupled-choreography/humanSocialLowFive";
import { humanSocialPinkyPromise } from "../../../internal/coupled-choreography/humanSocialPinkyPromise";
import { humanSocialRockPaperScissors } from "../../../internal/coupled-choreography/humanSocialRockPaperScissors";
import { humanSocialShoulderPat } from "../../../internal/coupled-choreography/humanSocialShoulderPat";
import { humanSocialThumbWrestle } from "../../../internal/coupled-choreography/humanSocialThumbWrestle";
import { humanSocialToast } from "../../../internal/coupled-choreography/humanSocialToast";
import { humanSocialToastOfFour } from "../../../internal/coupled-choreography/humanSocialToastOfFour";
import { humanSocialWhisper } from "../../../internal/coupled-choreography/humanSocialWhisper";
import { playArmWrestle } from "../../../internal/coupled-choreography/playArmWrestle";
import { playSupportedWalk } from "../../../internal/coupled-choreography/playSupportedWalk";
import { playSupportingWalk } from "../../../internal/coupled-choreography/playSupportingWalk";
import { shoulderClasp as humanShoulderClasp } from "../../../internal/coupled-choreography/shoulderClasp";

/**
 * Things two or more people do together or to each other in company.
 *
 * A function that takes a context plays one performer's part. A function that
 * takes nothing returns a mutual record, which casts every role of a shared act
 * for `AutoMovieMotionHumanChain.together`. Register the actions a record names,
 * such as `touch`, `support`, `bearing`, `borne` and `grapple`, beside it.
 */
export namespace AutoMovieMotionHumanSocial {
  /**
   * Whisper: bring the lips to the partner's left ear and stay two seconds
   * (provisional).
   *
   * @param context The occurrence, the partner and the kiss's other parameters.
   * @returns The prepared approach, hold and parting.
   * @mechanics delegated
   */
  export function whisper(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["whisper"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialWhisper(context);
  }

  /**
   * Kiss the partner's left cheek, in greeting or affection.
   *
   * @param context The occurrence, the partner and the kiss's other parameters.
   * @returns The prepared approach, contact and parting.
   * @mechanics delegated
   */
  export function cheekKiss(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["cheekKiss"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialCheekKiss(context);
  }

  /**
   * Kiss the partner's forehead, in tenderness or farewell.
   *
   * @param context The occurrence, the partner and the kiss's other parameters.
   * @returns The prepared approach, contact and parting.
   * @mechanics delegated
   */
  export function foreheadKiss(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["foreheadKiss"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialForeheadKiss(context);
  }

  /**
   * Pat the partner's shoulder twice, in encouragement or praise.
   *
   * @param context The occurrence, the shoulder as the target and the touch's
   *   other parameters.
   * @returns The prepared reach, pats and return.
   * @mechanics delegated
   */
  export function shoulderPat(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["shoulderPat"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialShoulderPat(context);
  }

  /**
   * Hold a comforting palm on the partner for two seconds (provisional).
   *
   * @param context The occurrence, the target and the touch's other parameters.
   * @returns The prepared reach, hold and return.
   * @mechanics delegated
   */
  export function comfort(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["comfort"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialComfort(context);
  }

  /**
   * Play one role of a fist bump at chest height, a greeting between peers.
   * {@link bump} casts both roles.
   *
   * @param context The occurrence, the partner and the meeting's other
   *   parameters.
   * @returns The prepared reach, contact and rebound.
   * @mechanics delegated
   */
  export function fistBump(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["fistBump"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialFistBump(context);
  }

  /**
   * Play one role of a low five at hip height: the initiator holds its palm up
   * and the responder strikes it.
   *
   * @param context The occurrence, the partner and the meeting's other
   *   parameters.
   * @returns The prepared reach, contact and rebound.
   * @mechanics delegated
   */
  export function lowFive(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["lowFive"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialLowFive(context);
  }

  /**
   * Play one role of a pinky promise. The hands meet as in {@link fistBump}; the
   * little fingers are not hooked.
   *
   * @param context The occurrence, the partner and the meeting's other
   *   parameters.
   * @returns The prepared reach, contact and rebound.
   * @mechanics delegated
   */
  export function pinkyPromise(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["pinkyPromise"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialPinkyPromise(context);
  }

  /**
   * Press the palm firmly and slowly on the partner, to steady or to stress a
   * point (Laban's press: strong, sustained, direct).
   *
   * @param context The occurrence, the target and the touch's other parameters.
   * @returns The prepared reach, press and return.
   * @mechanics delegated
   */
  export function firmPress(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["firmPress"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialFirmPress(context);
  }

  /**
   * Flick the fingertips once over the partner, as brushing lint off a shoulder
   * (Laban's flick: light, sudden, indirect).
   *
   * The stroke takes a flick gesture's 0.151 s (Moyle and Cockburn 2003).
   *
   * @param context The occurrence, the target and the touch's other parameters.
   * @returns The prepared reach, stroke and return.
   * @mechanics delegated
   */
  export function flickOff(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["social"]["flickOff"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanSocialFlickOff(context);
  }

  /**
   * Cast a criss-cross hug between facing partners staged close, the heads offset
   * (Dueren et al. 2021, https://doi.org/10.1016/j.actpsy.2021.103441).
   *
   * Each right arm goes round the partner's shoulder to the upper back and each
   * left arm round the waist to the lower back, for `hold` seconds, 1 when
   * absent. Both roles perform `touch`.
   *
   * @returns A fresh mutual record.
   */
  export function hug(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanTouch.IHold,
    "one" | "other"
  > {
    return humanHug();
  }

  /**
   * Cast two facing partners who each rest the right palm on the other's left
   * shoulder (Yahiro et al. 2026, https://doi.org/10.5100/jje.62.75) for `hold`
   * seconds, 1 when absent. Both roles perform `touch`.
   *
   * @returns A fresh mutual record.
   */
  export function shoulderClasp(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanTouch.IHold,
    "one" | "other"
  > {
    return humanShoulderClasp();
  }

  /**
   * Cast a fist bump between two. Both roles perform {@link fistBump}. With
   * `window`, film seconds, the fists meet no earlier than it opens and part as
   * it closes.
   *
   * @returns A fresh mutual record.
   */
  export function bump(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanSocial.IBump,
    "one" | "other"
  > {
    return humanSocialBump();
  }

  /**
   * Cast a toast: both bring the glass in the right hand to one shared point at
   * chest height, so that the rims meet. Both roles perform {@link fistBump}.
   *
   * Without `glasses` the toast is mimed with fists. `window` holds the clink over
   * film seconds, as for {@link bump}.
   *
   * @returns A fresh mutual record.
   */
  export function toast(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanSocial.IToast,
    "host" | "guest"
  > {
    return humanSocialToast();
  }

  /**
   * Cast a toast of four: `host` with `guest` and `third` with `fourth` clink at
   * once, each pair as in {@link toast}.
   *
   * With `at`, a world point in metres, all four bring their glasses there and the
   * four rims overlap.
   *
   * @returns A fresh mutual record.
   */
  export function toastOfFour(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanSocial.IToastOfFour,
    "host" | "guest" | "third" | "fourth"
  > {
    return humanSocialToastOfFour();
  }

  /**
   * Cast rock, paper, scissors: both roles perform `shakeFist` three times from
   * one start. The throw's hand shape is not set.
   *
   * @returns A fresh mutual record.
   */
  export function rockPaperScissors(): IAutoMovieMotionHumanMutual<
    object,
    "one" | "other"
  > {
    return humanSocialRockPaperScissors();
  }

  /**
   * Cast both seated roles of an arm wrestle with the author's winner. Both
   * perform {@link armWrestleRole} on one clock over one table.
   *
   * @returns A fresh mutual record.
   */
  export function armWrestle(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanSocial.IArmWrestle,
    "one" | "other"
  > {
    return humanSocialArmWrestle();
  }

  /**
   * Play one seated role of an arm wrestle. The right hands clasp over the table,
   * sway while the bout is even, and the winner's presses the loser's down. Both
   * elbows stay on the table.
   *
   * Events: `set` as the palms meet, `go`, `turn` as the winner presses, `pin` and
   * `relax` as the hands part.
   *
   * @param context The occurrence, the role, the partner, the table and the
   *   bout's clock.
   * @returns The prepared bout.
   * @mechanics delegated
   */
  export function armWrestleRole(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanArmWrestle.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playArmWrestle(context);
  }

  /**
   * Cast a thumb wrestle: both hold a handshake's clasp through five small pumps
   * at 2.43 Hz (Tagne et al. 2016). The thumbs' own play is not staged.
   *
   * @returns A fresh mutual record.
   */
  export function thumbWrestle(): IAutoMovieMotionHumanMutual<
    object,
    "one" | "other"
  > {
    return humanSocialThumbWrestle();
  }

  /**
   * Cast one person carrying another, as in a rescue or a piggyback. The `bearer`
   * performs `bearing` and the `borne` person `borne`, for `hold` seconds, 2 when
   * absent, with the lift and the set-down inside.
   *
   * @returns A fresh mutual record.
   */
  export function carry(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanCoupled.ICarry,
    "bearer" | "borne"
  > {
    return humanCoupledCarry();
  }

  /**
   * Cast one person helping another up from the floor. Both perform `support`.
   *
   * The helper squats and grips the helped person's hand, which holds on until
   * that person has risen through sitting and squatting and stands on their own
   * feet.
   *
   * @returns A fresh mutual record.
   */
  export function helpUp(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanCoupled.IHelpUp,
    IAutoMovieMotionHumanSupport.AssistRole
  > {
    return humanCoupledHelpUp();
  }

  /**
   * Cast one person walked between two helpers, all three facing the same way.
   *
   * The `helped` person performs {@link supportedWalk}; the `helper` on their left
   * and the `second` on their right perform {@link supportingWalk}. They walk for
   * `duration` seconds, 2 when absent.
   *
   * @returns A fresh mutual record.
   */
  export function supportWalk(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanCoupled.ISupportWalk,
    "helper" | "second" | "helped"
  > {
    return humanCoupledSupportWalk();
  }

  /**
   * Lay each arm over a helper's shoulders and walk between them on one's own
   * feet, a part of {@link supportWalk}.
   *
   * All three walk straight ahead at the slow outdoor pace of healthy adults, 0.82
   * m/s (Murtagh et al. 2021, Sports Med 51:125), the arms not swinging.
   *
   * Events: `drape` at the start, `walk` as the wrists arrive, and the walk's
   * toe-offs and heel strikes.
   *
   * @param context The occurrence, the two helpers and the seconds walked.
   * @returns The prepared drape and walk.
   * @mechanics delegated
   */
  export function supportedWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportedWalk>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playSupportedWalk(context);
  }

  /**
   * Walk beside a helped person, the far hand gripping the wrist they lay over
   * one's shoulders and the near palm on their back (US Army MD0001, two-man
   * support carry), a part of {@link supportWalk}.
   *
   * The helper on the left holds their left wrist, the helper on the right the
   * right one. Each palm stays on its helper's side of the back, so that the two
   * arms do not cross.
   *
   * Events: `drape` at the start, `walk` as the holds close, and the walk's
   * toe-offs and heel strikes.
   *
   * @param context The occurrence, the helped person, the other helper, the side
   *   and the seconds walked.
   * @returns The prepared holds and walk.
   * @mechanics delegated
   */
  export function supportingWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playSupportingWalk(context);
  }

  /**
   * Cast both roles of one authored grappling scene. The `initiator` and the
   * `receiver` both perform `grapple` with the same scene, lead side and result.
   *
   * @returns A fresh mutual record.
   */
  export function grappling(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanGrapple.IScene,
    IAutoMovieMotionHumanGrapple.Role
  > {
    return humanCoupledGrappling();
  }
}
