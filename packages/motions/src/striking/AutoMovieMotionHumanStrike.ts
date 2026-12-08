import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { strikeBind } from "../internal/strike/strikeBind";
import { strikeCut } from "../internal/strike/strikeCut";
import { strikeEnGarde } from "../internal/strike/strikeEnGarde";
import { strikeLunge } from "../internal/strike/strikeLunge";
import { strikeParry } from "../internal/strike/strikeParry";
import { strikeRiposte } from "../internal/strike/strikeRiposte";
import { strikeStageBladeFootwork } from "../internal/strike/strikeStageBladeFootwork";
import { strikeTaken } from "../internal/strike/strikeTaken";
import { kick as prepareKick } from "../internal/striking-actions/kick";
import { prepareHumanCloseStrike } from "../internal/striking-actions/prepareHumanCloseStrike";
import { prepareHumanFootStrike } from "../internal/striking-actions/prepareHumanFootStrike";
import { prepareHumanStrikeGuard } from "../internal/striking-actions/prepareHumanStrikeGuard";
import { prepareHumanStrikeKnee } from "../internal/striking-actions/prepareHumanStrikeKnee";
import { prepareHumanStrikePunch } from "../internal/striking-actions/prepareHumanStrikePunch";
import { prepareHumanStrikeStep } from "../internal/striking-actions/prepareHumanStrikeStep";

/**
 * The striking templates: the fighting stance and the strikes thrown from it.
 * Each returns its prepared motion.
 */
export namespace AutoMovieMotionHumanStrike {
  /**
   * Play the stage footwork between two floor marks.
   *
   * @mechanics delegated
   */
  export function stageBladeFootwork(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["stageBladeFootwork"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeStageBladeFootwork(context);
  }

  /**
   * Play the staged blade's guard.
   *
   * @mechanics delegated
   */
  export function enGarde(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["enGarde"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeEnGarde(context);
  }

  /**
   * Play the staged opening cut.
   *
   * @mechanics delegated
   */
  export function cut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["cut"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeCut(context);
  }

  /**
   * Play the staged lunge.
   *
   * @mechanics delegated
   */
  export function lunge(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["lunge"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeLunge(context);
  }

  /**
   * Play a parry of the action named by the scene.
   *
   * @mechanics delegated
   */
  export function parry(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["parry"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeParry(context);
  }

  /**
   * Play the parry and keep its staged hold.
   *
   * @mechanics delegated
   */
  export function bind(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["bind"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeBind(context);
  }

  /**
   * Play the staged reply after a parry.
   *
   * @mechanics delegated
   */
  export function riposte(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["riposte"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeRiposte(context);
  }

  /**
   * Keep the staged blade at the place where the named parry left it.
   *
   * @mechanics delegated
   */
  export function taken(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["taken"]>,
  ): IAutoMovieMotionHumanPrepared {
    return strikeTaken(context);
  }

  /**
   * Step in the stance's forward, back or sideways direction with both hands
   * keeping the guard. The foot on the side of travel moves first, and the
   * far foot follows to restore the stance without crossing.
   *
   * Each step takes `step.period`, with its two feet moving in sequence. A
   * turn without travel pivots on the lead foot, and a lead change mirrors
   * the last landing. An interrupted step's airborne foot lands first.
   *
   * @param context The occurrence, with the direction and optional length,
   *   count, turn, lead change and guard style.
   * @returns The prepared motion and its cuts to other guard actions.
   * @mechanics delegated
   */
  export function step(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanStrikeStep(context);
  }

  /**
   * Take the fighting stance and hold it.
   *
   * The feet step to the stance's places, the root sinks and turns, the chin
   * tucks and the stance bounces (`AutoMovieMotionHumanGuard.take`), while both
   * fists close and come up to the guard (`AutoMovieMotionHumanGuard.hold`,
   * `AutoMovieMotionHumanHand.shape`). The stance sets in `form`, 0.6 s, about
   * two of a fighter's footwork steps (provisional, missing: a measured time to
   * take a fighting stance); the guard holds through `set`, for the rest of
   * `duration` (1 s when absent).
   *
   * Events: `set` as the stance is taken.
   *
   * @param context The occurrence, with the stance's `stance` (`orthodox` leads
   *   with the left foot; the entry's lead when absent), `facing` and `style`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `duration`) for a
   *   duration under the 0.6 s the stance takes; give 0.6 s or more.
   * @mechanics delegated
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanStrikeGuard(context);
  }

  /**
   * Drive a knee into a target from the stance, or from a clinch on a person.
   *
   * The thigh lifts through 60 % of the way out and the hips drive in through
   * the rest (provisional reading of the clinch knee), the knee landing at the
   * chamber's share of the kick's delivery (Gavagan and Sayers 2017: the
   * preparation 0.074 s and the chamber, 14 % of the 1.02 s execution, over
   * those and the 11 % extension), read at the performer's skill; it recoils
   * over the kick's recoil (`AutoMovieMotionHumanWeapon.strike`). The trunk
   * leans 10° back from the target at the contact (provisional readings of
   * coaching photographs). On a person both palms clinch the neck's far sides
   * from `drive` to `impact`; else the gloves hold the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the target `at` and the `leg` (`lead`
   *   or `rear`, the rear when absent).
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) for a target
   *   of kind `none`; aim the knee at a person, a prop or a point.
   * @mechanics delegated
   */
  export function knee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanStrikeKnee(context);
  }

  /**
   * Throw a punch or a close hand strike at a target and recover to the guard.
   *
   * The hand's surface is driven onto the target and back
   * (`AutoMovieMotionHumanWeapon.strike`) while the other glove keeps the guard.
   * The trunk turns to carry the striking shoulder: a rear hand by twice the
   * stance's turn, square and past, a lead hook by that turn the other way. A
   * rear hand thrown in place pivots the rear foot on its ball. A target out of
   * the arm's reach is met by the lead foot stepping in and the rear dragged
   * after it, the stepping jab; a feint never steps. A foot the entry leaves in
   * the air lands by mid-delivery when no step takes it.
   *
   * The elbow at the contact follows the technique (IBA coaching manual, pp. 42
   * to 45): level for a hook, tucked for an uppercut, in front for a hammerfist
   * and at the least strain for the rest. The delivery is
   * `AutoMovieMotionHumanGuard.delivery`'s and the recovery the skill's
   * (`STRIKING_RANGES`); a combination leaves a punch at least 0.12 s
   * (provisional, missing: a measured shortest delivery in a combination), and a
   * miss passes 0.15 m clear (Liles, stage combat).
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the target `at`, the `technique`, the
   *   `hand` (`rear` for an uppercut and `lead` otherwise when absent), the
   *   `accuracy` and a `feint` share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `feint`) for a feint
   *   outside (0, 1); show part of the delivery, such as 0.4. Otherwise as
   *   `AutoMovieMotionHumanWeapon.strike` refuses.
   * @mechanics delegated
   */
  export function punch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanStrikePunch(context);
  }

  /**
   * Strike at close range with an elbow, a spinning backfist or the forehead.
   *
   * One template for every close strike; pass `technique`:
   *
   * - `horizontalElbow`, `risingElbow`, `descendingElbow`: the `arm`'s elbow
   *   driven onto the target with the arm folded
   *   (`AutoMovieMotionHumanWeapon.strike`), the trunk turning the striking
   *   shoulder forward 50°, 30° or 20° for the rear arm and 0.8 of it back for
   *   the lead (provisional readings of the coached hook and uppercut turns,
   *   missing: a measured trunk rotation for each elbow strike);
   * - `spinningElbow`, `spinningBackfist`: the body pivots a whole turn on the
   *   lead foot's ball over 4/3 of the delivery
   *   (`AutoMovieMotionHumanStep.shuffle`), the striking arm at the guard,
   *   then the elbow or the back of the hand lands in the last 2/3;
   * - `headbutt`: the forehead driven onto the target by the trunk's hinge
   *   from `drive`; on a person both palms clinch the neck's far sides from
   *   `drive` through `hold`.
   *
   * The delivery and the recovery are the punch's, read at the performer's
   * skill (`STRIKING_RANGES`); the recovery's first 0.4 holds a headbutt's
   * neck. The other glove holds the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and `recovered`
   * (`end`).
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `arm` (`lead` or `rear`, the rear when absent) and a `feint` share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `feint`) for a
   *   share outside (0, 1), and (axis `at`) for a target of kind `none`; aim
   *   the strike at a person, a prop or a point.
   * @mechanics delegated
   */
  export function closeStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanCloseStrike(context);
  }

  /**
   * Throw a round kick with the lower shin or a push kick (teep) with the ball
   * of the foot, and recoil to the stance.
   *
   * The knee rises toward a point a thigh's length before the hips, then the
   * striking surface is driven onto the target and back
   * (`AutoMovieMotionHumanWeapon.strike`) while both gloves hold the guard.
   * The delivery and the recoil are Gavagan and Sayers' (2017) round kick read
   * at the performer's skill (`STRIKING_RANGES`): the chamber at 0.66 of the
   * delivery, the contact at its end. The round kick lands at 0.55 of the
   * leg's peak speed, the push kick at 0.8 as it drives through. A round kick
   * entered before another round kick's `chamber` redirects it, landing at
   * what is left of that kick's delivery.
   *
   * Events: `launch` (`start`), `chamber`, `impact`, the decisive instant, and
   * `recovered` (`end`).
   *
   * @param context The occurrence, with the `technique` (`round` or `push`),
   *   the target `at`, the `leg` (`lead` or `rear`; the rear for a round kick
   *   and the lead for a push kick when absent), the `accuracy` and a `feint`
   *   share.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) for a target
   *   of kind `none`; aim the kick at a person, a prop or a point. `parameter`
   *   (axis `feint`) for a share outside (0, 0.66]; show part of the chamber.
   * @mechanics delegated
   */
  export function kick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareKick(context);
  }

  /**
   * Kick with the foot's heel or sole: a side, back, hook, crescent, axe,
   * stomp or sweep kick, optionally spinning or jumping.
   *
   * One template for every foot strike; pass `technique`, and `spin` or `jump`
   * for those variants. The foot is driven through a chamber, the knee raised
   * toward a point a thigh's length before the hips, and meets the target at
   * 82 % of the extension, after its peak speed (Wasik 2011), then recoils
   * (`AutoMovieMotionHumanWeapon.strike`). A crescent, a stomp and a sweep
   * strike with the sole, the others with the heel; a sweep lands through a
   * person instead of stopping on them. The body turns on the support ball, a
   * side kick a quarter turn and a back kick a half (mirrored for the left
   * leg), a spin a whole turn more over one more kick's delivery
   * (`AutoMovieMotionHumanStep.shuffle`). A jump flies the root to an apex a
   * quarter of the leg's length (provisional, missing: a measured jumping
   * kick's centre-of-mass rise), centred on the contact
   * (`AutoMovieMotionHumanFlight.arc`). The side kick's delivery is its own
   * measured range, the others the kick's (`STRIKING_RANGES`); both gloves
   * hold the guard.
   *
   * Events: `launch` (`start`), `impact`, the decisive instant, and `recovered`
   * (`end`).
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `leg` (`lead` or `rear`, the rear when absent), `spin` and `jump`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) for a target
   *   of kind `none`; aim the strike at a person, a prop or a point.
   * @mechanics delegated
   */
  export function footStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanFootStrike(context);
  }
}
