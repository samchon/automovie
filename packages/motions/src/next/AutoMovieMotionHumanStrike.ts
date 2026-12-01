import { AutoMovieMotionHumanStrikeLaws } from "./internal/AutoMovieMotionHumanStrikeLaws";
import { AutoMovieMotionHumanStrikePresets } from "./presets/AutoMovieMotionHumanStrikePresets";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanKnee,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanStrike,
} from "@automovie/interface";
import { AutoMovieMotionHumanStrikeRows } from "./internal/AutoMovieMotionHumanStrikeRows";

/**
 * The strikes: punches, kicks, knees and the close and foot strikes, which
 * share one timing model, the striking reach solve and the performer's skill
 * (`StrikingSkill`). A rear straight takes 0.31 s from launch to contact at
 * elite skill and 0.33 s at novice, and a jab less; a kick takes 0.33 s at
 * elite and 0.39 s at novice. A punch's instants are `launch`, `impact` and
 * `recovered` (`shown` instead of `impact` when it feints), a kick's `launch`,
 * `chamber`, `impact` and `replant`; a strike has no `contact` event, so
 * `sync({ of })` without `event` takes its impact. A kick is cut only into
 * another kick, and only until its chamber, so a `stand` or `guard` synced onto
 * a running kick is refused with its legal windows.
 *
 * A named technique that fixes only some of a law's parameters is a preset,
 * data spread into that law's parameters beside the target:
 * `AutoMovieMotionHumanStrike.JAB`, `CROSS`, the hooks, uppercuts, elbows,
 * kicks and knees (`IPunchPreset`, `IFootStrikePreset`, `ICloseStrikePreset`,
 * `IKickPreset` and `IKneePreset`); a preset adds no method.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `punch`: A punch: the fist's knuckles brought onto the target along a
 *   measured path and returned to the guard, with the trunk turning and the
 *   feet stepping or pivoting to carry the shoulder.
 * - `kick`: A kick: the round kick's lower shin or the push kick's ball of the
 *   foot brought onto the target, through a chamber, and recoiled to the
 *   replant.
 * - `knee`: A knee strike: the knee driven up and forward onto the target while
 *   the hands hold the opponent's head or neck (the clinch) or stay at the
 *   guard.
 * - `closeStrike`: The close strikes (`IAutoMovieMotionHumanCloseStrike`): an
 *   elbow, a spinning elbow or backfist, or a headbutt, out to the target on
 *   the punch's measured delivery and back to the guard over its hand
 *   recovery.
 * - `footStrike`: The foot strikes (`IAutoMovieMotionHumanFootStrike`): the
 *   kicking ankle from its plant through a chamber to the contact and back, the
 *   support leg planted on its ball, the pelvis turned, spun or lifted as the
 *   technique and its modifiers ask.
 * - `step`: Fighting-stance footwork: steps that keep the stance, the foot on the
 *   side of travel moving first and the other following to restore the stance
 *   without crossing (IBA coaching manual, pages 36 to 39).
 * - `martialArt`: Martial-art forms other than kickboxing: the karate horse
 *   stance (kiba-dachi), alternating straight punches from it (choku-zuki) and
 *   the tai chi push in a bow stance.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `ARMADA`: The armada preset: capoeira's armada, a whole turn and then the
 *   rear leg's straight sweep outward.
 * - `AXE_KICK`: The axeKick preset: an axe kick with the rear leg.
 * - `BACK_KICK`: The backKick preset: a back kick with the rear leg.
 * - `BACKFIST`: The backfist preset: a backfist with the lead hand.
 * - `CHAIN_PUNCH`: The chainPunch preset: a wing chun chain punch with the lead
 *   hand, a vertical fist along the centreline.
 * - `CRESCENT_KICK`: The crescentKick preset: a crescent kick with the rear leg.
 * - `CROSS`: The cross preset: a straight punch with the rear hand.
 * - `DESCENDING_ELBOW`: The descendingElbow preset: a descending elbow with the
 *   rear arm.
 * - `HAMMERFIST`: The hammerfist preset: a hammerfist with the rear hand.
 * - `HEADBUTT`: The headbutt preset: a headbutt, the forehead driven onto the
 *   target.
 * - `HOOK_KICK`: The hookKick preset: a hook kick with the lead leg.
 * - `HORIZONTAL_ELBOW`: The horizontalElbow preset: a horizontal elbow with the
 *   rear arm.
 * - `JAB`: The jab preset: a straight punch with the lead hand.
 * - `JUMPING_SIDE_KICK`: The jumpingSideKick preset: a jumping side kick with the
 *   lead leg.
 * - `LEAD_HOOK`: The leadHook preset: a hook with the lead hand.
 * - `LEAD_KNEE`: The leadKnee preset: a knee strike with the lead leg.
 * - `LEAD_UPPERCUT`: The leadUppercut preset: an uppercut with the lead hand.
 * - `LEG_SWEEP`: The legSweep preset: a leg sweep with the lead leg.
 * - `MEIA_LUA_DE_FRENTE`: The meiaLuaDeFrente preset: capoeira's meia-lua de
 *   frente, the rear leg's straight sweep inward across the front.
 * - `PALM_HEEL`: The palmHeel preset: a palm-heel strike with the rear hand.
 * - `PUSH_KICK`: The pushKick preset: a push kick with the lead foot.
 * - `REAR_CHAIN_PUNCH`: The rearChainPunch preset: a wing chun chain punch with
 *   the rear hand.
 * - `REAR_HOOK`: The rearHook preset: a hook with the rear hand.
 * - `REAR_KNEE`: The rearKnee preset: a knee strike with the rear leg.
 * - `REAR_UPPERCUT`: The rearUppercut preset: an uppercut with the rear hand.
 * - `RISING_ELBOW`: The risingElbow preset: a rising elbow with the rear arm.
 * - `ROUND_KICK`: The roundKick preset: a round kick with the rear leg.
 * - `SIDE_KICK`: The sideKick preset: a side kick with the lead leg.
 * - `SPINNING_BACKFIST`: The spinningBackfist preset: a spinning backfist with
 *   the rear arm.
 * - `SPINNING_ELBOW`: The spinningElbow preset: a spinning elbow with the rear
 *   arm.
 * - `SPINNING_HOOK_KICK`: The spinningHookKick preset: a spinning hook kick with
 *   the rear leg.
 * - `STOMP`: The stomp preset: a stomp with the rear leg onto a floor-level
 *   target.
 * - `SWITCH_KICK`: The switchKick preset: a round kick with the lead leg.
 * - `TEEP`: The teep preset: a push kick with the rear foot.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanStrike} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanStrike {
  /**
   * A punch: the fist's knuckles brought onto the target along a measured path
   * and returned to the guard, with the trunk turning and the feet stepping or
   * pivoting to carry the shoulder. It is the law behind the chain's `punch`.
   *
   * The target is another person's region, a prop's point, a free point or an
   * opponent imagined at range. The fist aims through the target, so it lands
   * at 0.78 of its peak speed.
   */
  export const punch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPunch.IParams> =
    AutoMovieMotionHumanStrikeLaws.punch;

  /**
   * A kick: the round kick's lower shin or the push kick's ball of the foot
   * brought onto the target through a chamber, then recoiled to the replant. It
   * is the law behind the chain's `kick`.
   *
   * The ankle travels from its plant through the chamber to the contact and
   * back, and the leg is solved to put the shin or the ball of the foot on the
   * target point.
   */
  export const kick: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKick.IParams> =
    AutoMovieMotionHumanStrikeLaws.kick;

  /**
   * A knee strike: the knee driven up and forward onto the target while the
   * hands hold the opponent's head or neck (the clinch) or stay at the guard.
   * It is the law behind the chain's `knee`.
   *
   * The hips square to the thigh and the support foot pivots on its ball. A
   * target beyond the thigh's range or the pelvis's travel is a declared miss
   * at full reach.
   */
  export const knee: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKnee.IParams> =
    AutoMovieMotionHumanStrikeLaws.knee;

  /**
   * The close strikes: an elbow, a spinning elbow or backfist, or a headbutt,
   * delivered to the target on the punch's timing and returned to the guard. It
   * is the law behind the chain's `closeStrike`.
   *
   * The pelvis and trunk turn to bring the striking shoulder forward, or the
   * stance spins a whole turn on the lead foot's ball, and the pelvis shifts
   * along the line as far as the landing needs.
   */
  export const closeStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCloseStrike.IParams> =
    AutoMovieMotionHumanStrikeLaws.closeStrike;

  /**
   * The foot strikes beyond the round and push kicks: the kicking ankle from
   * its plant through a chamber to the contact and back, the support leg on its
   * ball, and the pelvis turned, spun or lifted as the technique asks. It is
   * the law behind the chain's `footStrike`.
   *
   * A target higher than the hip's range tilts the body away over the support
   * hip. A contact beyond the leg's reach lands short at full reach.
   */
  export const footStrike: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFootStrike.IParams> =
    AutoMovieMotionHumanStrikeLaws.footStrike;

  /**
   * Fighting-stance footwork: steps that keep the stance. The foot on the side
   * of travel moves first and the other follows without crossing: forward, the
   * lead foot then the rear; back, the rear then the lead; sideways, the near
   * foot then the far (IBA coaching manual, pages 36 to 39). It is the law
   * behind the chain's `step`.
   */
  export const step: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStep.IParams> =
    AutoMovieMotionHumanStrikeLaws.step;

  /**
   * Martial-art forms other than kickboxing: the karate horse stance
   * (kiba-dachi), alternating straight punches from it (choku-zuki) and the tai
   * chi push in a bow stance. It is the law behind the chain's `martialArt`.
   *
   * In the horse stance the feet stand about two shoulder widths apart and the
   * hips sink a fifth of the thigh. In choku-zuki each fist leaves a waist-high
   * chamber and reaches the midline at chest height while the other returns to
   * its chamber.
   */
  export const martialArt: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanMartialArt.IParams> =
    AutoMovieMotionHumanStrikeLaws.martialArt;

  /**
   * The armada preset for `footStrike`: capoeira's armada, a whole turn and
   * then the rear leg's straight sweep outward. Spread it into the chain's
   * `footStrike` parameters beside the target (`at`).
   */
  export const ARMADA: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.ARMADA;

  /**
   * The axe kick preset for `footStrike`: an axe kick with the rear leg. Spread
   * it into the chain's `footStrike` parameters beside the target (`at`).
   */
  export const AXE_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.AXE_KICK;

  /**
   * The back kick preset for `footStrike`: a back kick with the rear leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export const BACK_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.BACK_KICK;

  /**
   * The backfist preset for `punch`: a backfist with the lead hand. Spread it
   * into the chain's `punch` parameters beside the target (`at`).
   */
  export const BACKFIST: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.BACKFIST;

  /**
   * The chain punch preset for `punch`: a wing chun chain punch with the lead
   * hand, a vertical fist along the centreline. Spread it into the chain's
   * `punch` parameters beside the target (`at`).
   */
  export const CHAIN_PUNCH: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.CHAIN_PUNCH;

  /**
   * The crescent kick preset for `footStrike`: a crescent kick with the rear
   * leg. Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export const CRESCENT_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.CRESCENT_KICK;

  /**
   * The cross preset for `punch`: a straight punch with the rear hand. Spread
   * it into the chain's `punch` parameters beside the target (`at`).
   */
  export const CROSS: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.CROSS;

  /**
   * The descending elbow preset for `closeStrike`: a descending elbow with the
   * rear arm. Spread it into the chain's `closeStrike` parameters beside the
   * target (`at`).
   */
  export const DESCENDING_ELBOW: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.DESCENDING_ELBOW;

  /**
   * The hammerfist preset for `punch`: a hammerfist with the rear hand. Spread
   * it into the chain's `punch` parameters beside the target (`at`).
   */
  export const HAMMERFIST: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.HAMMERFIST;

  /**
   * The headbutt preset for `closeStrike`: the forehead driven onto the target.
   * Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export const HEADBUTT: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.HEADBUTT;

  /**
   * The hook kick preset for `footStrike`: a hook kick with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export const HOOK_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.HOOK_KICK;

  /**
   * The horizontal elbow preset for `closeStrike`: a horizontal elbow with the
   * rear arm. Spread it into the chain's `closeStrike` parameters beside the
   * target (`at`).
   */
  export const HORIZONTAL_ELBOW: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.HORIZONTAL_ELBOW;

  /**
   * The jab preset for `punch`: a straight punch with the lead hand. Spread it
   * into the chain's `punch` parameters beside the target (`at`).
   */
  export const JAB: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.JAB;

  /**
   * The jumping side kick preset for `footStrike`: a jumping side kick with the
   * lead leg. Spread it into the chain's `footStrike` parameters beside the
   * target (`at`).
   */
  export const JUMPING_SIDE_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.JUMPING_SIDE_KICK;

  /**
   * The lead hook preset for `punch`: a hook with the lead hand. Spread it into
   * the chain's `punch` parameters beside the target (`at`).
   */
  export const LEAD_HOOK: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.LEAD_HOOK;

  /**
   * The lead knee preset for `knee`: a knee strike with the lead leg. Spread it
   * into the chain's `knee` parameters beside the target (`at`).
   */
  export const LEAD_KNEE: IAutoMovieMotionHumanStrike.IKneePreset =
    AutoMovieMotionHumanStrikePresets.LEAD_KNEE;

  /**
   * The lead uppercut preset for `punch`: an uppercut with the lead hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export const LEAD_UPPERCUT: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.LEAD_UPPERCUT;

  /**
   * The leg sweep preset for `footStrike`: a leg sweep with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export const LEG_SWEEP: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.LEG_SWEEP;

  /**
   * The meia-lua de frente preset for `footStrike`: capoeira's meia-lua de
   * frente, the rear leg's straight sweep inward across the front. Spread it
   * into the chain's `footStrike` parameters beside the target (`at`).
   */
  export const MEIA_LUA_DE_FRENTE: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.MEIA_LUA_DE_FRENTE;

  /**
   * The palm heel preset for `punch`: a palm-heel strike with the rear hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export const PALM_HEEL: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.PALM_HEEL;

  /**
   * The push kick preset for `kick`: a push kick with the lead foot. Spread it
   * into the chain's `kick` parameters beside the target (`at`).
   */
  export const PUSH_KICK: IAutoMovieMotionHumanStrike.IKickPreset =
    AutoMovieMotionHumanStrikePresets.PUSH_KICK;

  /**
   * The rear chain punch preset for `punch`: a wing chun chain punch with the
   * rear hand. Spread it into the chain's `punch` parameters beside the target
   * (`at`).
   */
  export const REAR_CHAIN_PUNCH: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.REAR_CHAIN_PUNCH;

  /**
   * The rear hook preset for `punch`: a hook with the rear hand. Spread it into
   * the chain's `punch` parameters beside the target (`at`).
   */
  export const REAR_HOOK: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.REAR_HOOK;

  /**
   * The rear knee preset for `knee`: a knee strike with the rear leg. Spread it
   * into the chain's `knee` parameters beside the target (`at`).
   */
  export const REAR_KNEE: IAutoMovieMotionHumanStrike.IKneePreset =
    AutoMovieMotionHumanStrikePresets.REAR_KNEE;

  /**
   * The rear uppercut preset for `punch`: an uppercut with the rear hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export const REAR_UPPERCUT: IAutoMovieMotionHumanStrike.IPunchPreset =
    AutoMovieMotionHumanStrikePresets.REAR_UPPERCUT;

  /**
   * The rising elbow preset for `closeStrike`: a rising elbow with the rear
   * arm. Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export const RISING_ELBOW: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.RISING_ELBOW;

  /**
   * The round kick preset for `kick`: a round kick with the rear leg. Spread it
   * into the chain's `kick` parameters beside the target (`at`).
   */
  export const ROUND_KICK: IAutoMovieMotionHumanStrike.IKickPreset =
    AutoMovieMotionHumanStrikePresets.ROUND_KICK;

  /**
   * The side kick preset for `footStrike`: a side kick with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export const SIDE_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.SIDE_KICK;

  /**
   * The spinning backfist preset for `closeStrike`: a spinning backfist with
   * the rear arm. Spread it into the chain's `closeStrike` parameters beside
   * the target (`at`).
   */
  export const SPINNING_BACKFIST: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.SPINNING_BACKFIST;

  /**
   * The spinning elbow preset for `closeStrike`: a spinning elbow with the rear
   * arm. Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export const SPINNING_ELBOW: IAutoMovieMotionHumanStrike.ICloseStrikePreset =
    AutoMovieMotionHumanStrikePresets.SPINNING_ELBOW;

  /**
   * The spinning hook kick preset for `footStrike`: a spinning hook kick with
   * the rear leg. Spread it into the chain's `footStrike` parameters beside the
   * target (`at`).
   */
  export const SPINNING_HOOK_KICK: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.SPINNING_HOOK_KICK;

  /**
   * The stomp preset for `footStrike`: a stomp with the rear leg onto a
   * floor-level target. Spread it into the chain's `footStrike` parameters
   * beside the target (`at`).
   */
  export const STOMP: IAutoMovieMotionHumanStrike.IFootStrikePreset =
    AutoMovieMotionHumanStrikePresets.STOMP;

  /**
   * The switch kick preset for `kick`: a round kick with the lead leg. Spread
   * it into the chain's `kick` parameters beside the target (`at`).
   */
  export const SWITCH_KICK: IAutoMovieMotionHumanStrike.IKickPreset =
    AutoMovieMotionHumanStrikePresets.SWITCH_KICK;

  /**
   * The teep preset for `kick`: a push kick with the rear foot. Spread it into
   * the chain's `kick` parameters beside the target (`at`).
   */
  export const TEEP: IAutoMovieMotionHumanStrike.IKickPreset =
    AutoMovieMotionHumanStrikePresets.TEEP;

  /**
   * The body measurements the striking laws read: where a posture puts the
   * shoulders, hips and head, where a weapon point sits relative to its wrist
   * or ankle, the closed fist's finger angles, and another body's limbs as
   * capsules for contact tests.
   */
  export import StrikingBody = AutoMovieMotionHumanStrikeRows.StrikingBody;
}
