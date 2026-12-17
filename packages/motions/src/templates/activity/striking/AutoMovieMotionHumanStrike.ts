import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanLexiconStrikeParams,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { STRIKE_ROWS } from "../../../internal/striking-actions/STRIKE_ROWS";
import { playCloseStrike } from "../../../internal/striking-actions/playCloseStrike";
import { playDefend } from "../../../internal/striking-actions/playDefend";
import { playFootStrike } from "../../../internal/striking-actions/playFootStrike";
import { playGuard } from "../../../internal/striking-actions/playGuard";
import { playKick } from "../../../internal/striking-actions/playKick";
import { playKnee } from "../../../internal/striking-actions/playKnee";
import { playPunch } from "../../../internal/striking-actions/playPunch";
import { playStep } from "../../../internal/striking-actions/playStep";
import { playBladeAttack } from "../../../internal/striking-blade/playBladeAttack";
import { playBladeFootwork } from "../../../internal/striking-blade/playBladeFootwork";
import { playBladeGuard } from "../../../internal/striking-blade/playBladeGuard";
import { playBladeParry } from "../../../internal/striking-blade/playBladeParry";
import { playBladeTaken } from "../../../internal/striking-blade/playBladeTaken";

/** A prepared action, or the findings with any admitted motion. */
type Outcome = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

/**
 * The fighting stance, the strikes thrown from it and the defences against them,
 * with the beats of a staged blade.
 *
 * Open a fight with {@link guard} or {@link enGarde}. Place each following
 * strike, defence or step at the decisive instant of the one before (`impact`,
 * `set` or `stroke`), so that the fighter goes from one to the next out of the
 * guard.
 */
export namespace AutoMovieMotionHumanStrike {
  /**
   * Shift the stance between two floor marks on a blade set.
   *
   * Events: `firstLift`, `firstSettle`, `followLift` and `followSettle` of the two
   * feet, and `propCue` where the author places it.
   *
   * @param context The occurrence, with the `style`, the `direction` and the
   *   optional distance in metres and duration in seconds.
   */
  export function stageBladeFootwork(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["stageBladeFootwork"]>,
  ): Outcome {
    return playBladeFootwork(context);
  }

  /**
   * Wait with the hilt low in front and the point at the opponent, to the end.
   *
   * @param context The occurrence holding the `blade`, with its `duration`.
   */
  export function enGarde(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["enGarde"]>,
  ): Outcome {
    return playBladeGuard(context);
  }

  /**
   * Cut down at the target from above.
   *
   * Events: `strokeStart`, `stroke` as the edge meets the target, and `strokeEnd`.
   *
   * @param context The occurrence holding the `blade`, with the `target`.
   */
  export function cut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["cut"]>,
  ): Outcome {
    return playBladeAttack({
      ...context,
      params: { ...context.params, from: "above" },
    });
  }

  /**
   * Thrust with the leading foot's long step, then recover.
   *
   * @param context The occurrence holding the `blade`, with the `target`.
   */
  export function lunge(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["lunge"]>,
  ): Outcome {
    return playBladeAttack({
      ...context,
      params: { ...context.params, advance: "lunge" },
    });
  }

  /**
   * Meet an attacking blade with the strong of one's own, or close a line as a
   * drill.
   *
   * The attack it meets is placed with `outcome: "parried"`. Cut an answer in from
   * `stroke`, where the blades meet.
   *
   * @param context The occurrence holding the `blade`, with the attack `against`
   *   which it parries or the `line` it closes, and the `hold` in seconds.
   */
  export function parry(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["parry"]>,
  ): Outcome {
    return playBladeParry(context);
  }

  /**
   * Parry and stay on the attacker's blade for a second (provisional).
   *
   * @param context The occurrence, as {@link parry}'s.
   */
  export function bind(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["bind"]>,
  ): Outcome {
    return playBladeParry({
      ...context,
      params: { ...context.params, hold: 1 },
    });
  }

  /**
   * Thrust out of a parry.
   *
   * @param context The occurrence holding the `blade`, with the `target`.
   */
  export function riposte(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["riposte"]>,
  ): Outcome {
    return playBladeAttack(context);
  }

  /**
   * Keep the stopped blade on the parry that took it, wherever it is carried.
   *
   * @param context The occurrence holding the `blade`, with the parry `against`
   *   and the action `until` whose end frees it.
   */
  export function taken(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["taken"]>,
  ): Outcome {
    return playBladeTaken(context);
  }

  /**
   * Step, turn or change the lead with both hands at the guard.
   *
   * The foot on the side of travel moves first and the other follows without
   * crossing. A turn without travel pivots on the lead foot.
   *
   * @param context The occurrence, with the `direction` and the optional length,
   *   count, turn, lead and guard.
   */
  export function step(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
  ): Outcome {
    return playStep(context);
  }

  /**
   * Take the fighting stance and hold it.
   *
   * Events: `set` as the stance is taken.
   *
   * @param context The occurrence, with the `stance` (`orthodox` leads with the
   *   left foot, the entered lead when absent), what it faces, the hands' `style`
   *   and the `duration` in seconds.
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
  ): Outcome {
    return playGuard(context);
  }

  /**
   * Defend against one placed strike at this performer.
   *
   * The defence answers the strike as the defender sees it, so it can come late
   * or fail. A defending limb holds where it meets the attacker's.
   *
   * Events: `read`, `set`, the strike's `contact`, `release` and `recovered`.
   *
   * @param context The occurrence, with the `kind`, the strike `against` and the
   *   optional `outcome` the scene asks for.
   */
  export function defend(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
  ): Outcome {
    return playDefend(context);
  }

  /**
   * Drive a knee into the target, from a clinch when it is a person.
   *
   * Events: `launch`, `impact` and `recovered`.
   *
   * @param context The occurrence, with the target `at` and the `leg`, the rear
   *   one when absent.
   */
  export function knee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnee.IParams>,
  ): Outcome {
    return playKnee(context);
  }

  /**
   * Throw a hand strike and recover to the guard, the other glove at the guard.
   *
   * Events: `launch`, `impact` and `recovered`.
   *
   * @param context The occurrence, with the target `at`, the `technique`, the
   *   `hand`, the `accuracy` and a `feint` share.
   */
  export function punch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPunch.IParams>,
  ): Outcome {
    return playPunch(context);
  }

  /**
   * Strike at close range with an elbow, the back of the hand or the forehead.
   *
   * Events: `launch`, `impact` and `recovered`.
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `arm`, the rear one when absent, and a `feint` share.
   */
  export function closeStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCloseStrike.IParams>,
  ): Outcome {
    return playCloseStrike(context);
  }

  /**
   * Throw a round kick with the shin or a push kick with the ball of the foot.
   *
   * A kick that cuts another before its `chamber` goes on with the raised leg.
   *
   * Events: `launch`, `chamber`, `impact` and `recovered`.
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `leg`, the `accuracy` and a `feint` share.
   */
  export function kick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
  ): Outcome {
    return playKick(context);
  }

  /**
   * Strike with the heel or the sole, on the ground, in a spin or in a jump.
   *
   * Events: `launch`, `impact` and `recovered`.
   *
   * @param context The occurrence, with the `technique`, the target `at`, the
   *   `leg`, the rear one when absent, `spin` and `jump`.
   */
  export function footStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
  ): Outcome {
    return playFootStrike(context);
  }

  /** Throw the lead hand's straight punch ({@link punch}). */
  export function jab(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["jab"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.jab.params },
    });
  }

  /** Throw the rear hand's straight punch ({@link punch}). */
  export function cross(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["cross"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.cross.params },
    });
  }

  /** Throw the lead hand's hook ({@link punch}). */
  export function leadHook(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["leadHook"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.leadHook.params },
    });
  }

  /** Throw the rear hand's hook ({@link punch}). */
  export function rearHook(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["rearHook"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.rearHook.params },
    });
  }

  /** Throw the lead hand's uppercut ({@link punch}). */
  export function leadUppercut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["leadUppercut"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.leadUppercut.params },
    });
  }

  /** Throw the rear hand's uppercut ({@link punch}). */
  export function rearUppercut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["rearUppercut"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.rearUppercut.params },
    });
  }

  /** Throw the lead vertical fist of a chain ({@link punch}). */
  export function chainPunch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["chainPunch"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.chainPunch.params },
    });
  }

  /** Throw the rear vertical fist of a chain ({@link punch}). */
  export function rearChainPunch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["rearChainPunch"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.rearChainPunch.params },
    });
  }

  /** Whip the back of the lead fist onto the target ({@link punch}). */
  export function backfist(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["backfist"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.backfist.params },
    });
  }

  /** Bring the bottom of the rear fist down ({@link punch}). */
  export function hammerfist(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["hammerfist"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.hammerfist.params },
    });
  }

  /** Drive the heel of the rear palm ({@link punch}). */
  export function palmHeel(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["palmHeel"]>,
  ): Outcome {
    return playPunch({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.palmHeel.params },
    });
  }

  /** Swing the rear elbow level ({@link closeStrike}). */
  export function horizontalElbow(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["horizontalElbow"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.horizontalElbow.params },
    });
  }

  /** Drive the rear elbow up ({@link closeStrike}). */
  export function risingElbow(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["risingElbow"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.risingElbow.params },
    });
  }

  /** Bring the rear elbow down ({@link closeStrike}). */
  export function descendingElbow(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["descendingElbow"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.descendingElbow.params },
    });
  }

  /** Land the rear elbow out of a whole turn ({@link closeStrike}). */
  export function spinningElbow(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["spinningElbow"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.spinningElbow.params },
    });
  }

  /** Land the back of the rear hand out of a whole turn ({@link closeStrike}). */
  export function spinningBackfist(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["spinningBackfist"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.spinningBackfist.params },
    });
  }

  /** Drive the forehead, from a clinch on a person ({@link closeStrike}). */
  export function headbutt(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["headbutt"]>,
  ): Outcome {
    return playCloseStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.headbutt.params },
    });
  }

  /** Thrust the lead heel out sideways ({@link footStrike}). */
  export function sideKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["sideKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.sideKick.params },
    });
  }

  /** Thrust the rear heel out backward ({@link footStrike}). */
  export function backKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["backKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.backKick.params },
    });
  }

  /** Whip the lead heel back across the target ({@link footStrike}). */
  export function hookKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["hookKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.hookKick.params },
    });
  }

  /** Sweep the rear sole across in an arc ({@link footStrike}). */
  export function crescentKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["crescentKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.crescentKick.params },
    });
  }

  /** Capoeira's half moon from the front, a crescent ({@link footStrike}). */
  export function meiaLuaDeFrente(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["meiaLuaDeFrente"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.meiaLuaDeFrente.params },
    });
  }

  /** Capoeira's armada, a spinning hook of the rear leg ({@link footStrike}). */
  export function armada(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["armada"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.armada.params },
    });
  }

  /** Drop the raised rear heel ({@link footStrike}). */
  export function axeKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["axeKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.axeKick.params },
    });
  }

  /** Drive the rear sole down ({@link footStrike}). */
  export function stomp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["stomp"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.stomp.params },
    });
  }

  /** Sweep the lead sole through a leg ({@link footStrike}). */
  export function legSweep(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["legSweep"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.legSweep.params },
    });
  }

  /** Hook the rear heel out of a whole turn ({@link footStrike}). */
  export function spinningHookKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["spinningHookKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.spinningHookKick.params },
    });
  }

  /** Thrust the lead heel sideways at the top of a jump ({@link footStrike}). */
  export function jumpingSideKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["jumpingSideKick"]>,
  ): Outcome {
    return playFootStrike({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.jumpingSideKick.params },
    });
  }

  /** Swing the rear shin round ({@link kick}). */
  export function roundKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["roundKick"]>,
  ): Outcome {
    return playKick({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.roundKick.params },
    });
  }

  /** Swing the lead shin round ({@link kick}). */
  export function switchKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["switchKick"]>,
  ): Outcome {
    return playKick({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.switchKick.params },
    });
  }

  /** Push the target off with the lead foot ({@link kick}). */
  export function pushKick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["pushKick"]>,
  ): Outcome {
    return playKick({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.pushKick.params },
    });
  }

  /** Throw Muay Thai's push kick ({@link kick}). */
  export function teep(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["teep"]>,
  ): Outcome {
    return playKick({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.teep.params },
    });
  }

  /** Drive the lead knee ({@link knee}). */
  export function leadKnee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["leadKnee"]>,
  ): Outcome {
    return playKnee({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.leadKnee.params },
    });
  }

  /** Drive the rear knee ({@link knee}). */
  export function rearKnee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconStrikeParams["rearKnee"]>,
  ): Outcome {
    return playKnee({
      ...context,
      params: { ...context.params, ...STRIKE_ROWS.rearKnee.params },
    });
  }
}
