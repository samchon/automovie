import { AutoMovieMotionHumanStrikeLaws } from "./internal/AutoMovieMotionHumanStrikeLaws";
import { AutoMovieMotionHumanStrikeRows } from "./internal/AutoMovieMotionHumanStrikeRows";
import { AutoMovieMotionHumanStrikePresets } from "./presets/AutoMovieMotionHumanStrikePresets";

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
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `StrikingAim`: How a strike follows its target: the goal planned at the
 *   launch from where the target is predicted to be at contact, and then online
 *   corrections, each a minimum-jerk unit superposed on the strike's goal, as
 *   the target is seen to move.
 * - `StrikingBody`: The body facts striking laws read: where a posture puts the
 *   shoulders, hips and head before any limb is solved, where a weapon socket
 *   sits relative to its wrist or ankle under a hand or foot rotation, the
 *   closed fist's finger angles, and another body's limbs as capsules for the
 *   contact sweep.
 * - `StrikingContact`: When and where a moving weapon first touches a surface of
 *   another body.
 * - `StrikingQuality`: Where a strike lands relative to its aim: the author's
 *   declared accuracy plus the performer's seeded endpoint scatter.
 * - `StrikingReach`: The goal maths of bringing a weapon surface onto a target
 *   point: where a two-segment limb's middle joint (elbow or knee) and end
 *   joint (wrist or ankle) must be for a point on its distal segment to sit on
 *   the target, the flexion that takes, and the declared rule when the target
 *   is out of reach.
 * - `StrikingSkill`: The striking family's measured timing, speed, reaction and
 *   guard numbers, from novice to elite, as `HumanSkill.quantity` reads them.
 * - `StrikingGuardYield`: How far a guard facing a person steps back so that the
 *   two fighters' guards, both held, stand clear of each other: no joint of
 *   either body inside the other's colliders (the partner verdict's reading,
 *   `HumanColliders.distance`), whatever the two bodies' sizes.
 * - `StrikingStance`: The fighting stance uses separate tracks, soft knees, a
 *   leading shoulder and glove goals measured from the performer's own head.
 * - `StrikingStroke`: One strike's end-joint path (the wrist or the ankle), from
 *   its launch through an optional via point (a kick's chamber) to its contact
 *   and back, as superposed minimum-jerk units, with the target's online
 *   corrections and the stop at the first surface the weapon meets.
 * - `StrikingTarget`: The relations every striking law reads from its entry state
 *   and its target: which side leads, the line to the target, the feet as
 *   placed, and how a foot steps along the line or pivots on its ball.
 * - `StrikingTwist`: A strike's trunk turn laid on the trunk it enters with: the
 *   spine and the chest each twisted by the given share, their flexion and side
 *   bend kept.
 * - `StrikingRecord`: What a planned strike decided, for audits and captures: the
 *   landing offset it intended (declared accuracy plus seeded scatter), the
 *   goal it planned at its launch, how its reach solve came out, and the second
 *   its weapon met a surface.
 * - `StrikingHeld`: A thing held in the hand as the effector of an action: a
 *   blade whose point and edge are aimed, a firearm whose muzzle is aimed.
 * - `StrikingBlade`: The stroke of a held tool, shared by every blade and firearm
 *   action: the tool is taken from where the hand holds it to a ready pose,
 *   carried along a path to its decisive pose, kept there and returned, while
 *   the feet stay or the leading foot steps or lunges under it.
 * - `StrikingRoll`: Whether the arm can hold a held tool in a pose, and the turn
 *   of the tool about its own line where the action leaves it free.
 * - `StrikingAdvance`: The advance of a stroke: how the body goes with a held
 *   tool's cut, thrust or presentation.
 * - `Lexicon`: The strikes as rows on the grammar: each named technique is a row
 *   of the shipped law that owns its geometry and its outcome, the effector and
 *   the side fixed, the target and the accuracy the composition's.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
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
  export import punch = AutoMovieMotionHumanStrikeLaws.punch;

  /**
   * A kick: the round kick's lower shin or the push kick's ball of the foot
   * brought onto the target through a chamber, then recoiled to the replant. It
   * is the law behind the chain's `kick`.
   *
   * The ankle travels from its plant through the chamber to the contact and
   * back, and the leg is solved to put the shin or the ball of the foot on the
   * target point.
   */
  export import kick = AutoMovieMotionHumanStrikeLaws.kick;

  /**
   * A knee strike: the knee driven up and forward onto the target while the
   * hands hold the opponent's head or neck (the clinch) or stay at the guard.
   * It is the law behind the chain's `knee`.
   *
   * The hips square to the thigh and the support foot pivots on its ball. A
   * target beyond the thigh's range or the pelvis's travel is a declared miss
   * at full reach.
   */
  export import knee = AutoMovieMotionHumanStrikeLaws.knee;

  /**
   * The close strikes: an elbow, a spinning elbow or backfist, or a headbutt,
   * delivered to the target on the punch's timing and returned to the guard. It
   * is the law behind the chain's `closeStrike`.
   *
   * The pelvis and trunk turn to bring the striking shoulder forward, or the
   * stance spins a whole turn on the lead foot's ball, and the pelvis shifts
   * along the line as far as the landing needs.
   */
  export import closeStrike = AutoMovieMotionHumanStrikeLaws.closeStrike;

  /**
   * The foot strikes beyond the round and push kicks: the kicking ankle from
   * its plant through a chamber to the contact and back, the support leg on its
   * ball, and the pelvis turned, spun or lifted as the technique asks. It is
   * the law behind the chain's `footStrike`.
   *
   * A target higher than the hip's range tilts the body away over the support
   * hip. A contact beyond the leg's reach lands short at full reach.
   */
  export import footStrike = AutoMovieMotionHumanStrikeLaws.footStrike;

  /**
   * Fighting-stance footwork: steps that keep the stance. The foot on the side
   * of travel moves first and the other follows without crossing: forward, the
   * lead foot then the rear; back, the rear then the lead; sideways, the near
   * foot then the far (IBA coaching manual, pages 36 to 39). It is the law
   * behind the chain's `step`.
   */
  export import step = AutoMovieMotionHumanStrikeLaws.step;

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
  export import martialArt = AutoMovieMotionHumanStrikeLaws.martialArt;

  /**
   * How a strike follows a moving target. The strike aims where the target is
   * predicted to be at contact, then corrects its goal each film frame as the
   * target is seen to move, each correction starting after a visual reaction
   * delay.
   */
  export import StrikingAim = AutoMovieMotionHumanStrikeRows.StrikingAim;

  /**
   * The body measurements the striking laws read: where a posture puts the
   * shoulders, hips and head, where a weapon point sits relative to its wrist
   * or ankle, the closed fist's finger angles, and another body's limbs as
   * capsules for contact tests.
   */
  export import StrikingBody = AutoMovieMotionHumanStrikeRows.StrikingBody;

  /**
   * When and where a moving weapon first touches another body. The weapon is a
   * point on its striking surface (the knuckles, the shin, the knee, the sole),
   * and the other body is its own collision shapes, so a strike meets whatever
   * lies on its line: the aimed region, a blocking forearm, a glove or a
   * checking shin.
   */
  export import StrikingContact = AutoMovieMotionHumanStrikeRows.StrikingContact;

  /**
   * Where a strike lands relative to its aim: the declared accuracy plus the
   * performer's seeded scatter.
   *
   * `hit` lands on the aim point and stops on the first surface it meets;
   * `graze` lands one weapon width beside it and follows through; `miss` passes
   * two weapon widths and 5 cm clear; a vector is a world offset. A novice
   * scatters in every direction, an expert less.
   */
  export import StrikingQuality = AutoMovieMotionHumanStrikeRows.StrikingQuality;

  /**
   * Where a two-segment limb's middle joint (elbow or knee) and end joint
   * (wrist or ankle) must be for a point on its far segment to sit on a target,
   * the flexion that takes, and what happens when the target is out of reach.
   */
  export import StrikingReach = AutoMovieMotionHumanStrikeRows.StrikingReach;

  /**
   * The striking family's measured timing, speed, reaction and guard values
   * from novice to elite. Elite durations are measured means of trained
   * fighters; the novice end scales them. A rear straight punch takes 0.31 s
   * from launch to contact at elite skill.
   */
  export import StrikingSkill = AutoMovieMotionHumanStrikeRows.StrikingSkill;

  /**
   * How far a guard facing another fighter steps back so that both guards,
   * held, stand clear of each other: no joint of either body inside the other's
   * collision shapes, whatever the two bodies' sizes.
   */
  export import StrikingGuardYield = AutoMovieMotionHumanStrikeRows.StrikingGuardYield;

  /**
   * The fighting stance: feet on separate tracks about 1.2 shoulder widths
   * apart along the line, knees bent about 32 degrees, the body turned 30
   * degrees with the lead shoulder forward, and both gloves near ear height,
   * measured from the performer's own head (IBA coaching manual, pages 34 to
   * 39).
   */
  export import StrikingStance = AutoMovieMotionHumanStrikeRows.StrikingStance;

  /**
   * One strike's wrist or ankle path from its launch, through an optional via
   * point such as a kick's chamber, to the contact and back, with the
   * corrections that follow a moving target and the stop at the first surface
   * the weapon meets. The strike aims through its target, so it lands moving
   * fast instead of arriving at rest.
   */
  export import StrikingStroke = AutoMovieMotionHumanStrikeRows.StrikingStroke;

  /**
   * What every striking law reads from its entry state and its target: which
   * side leads, the line to the target, where the feet stand, and how a foot
   * steps along the line or pivots on its ball.
   */
  export import StrikingTarget = AutoMovieMotionHumanStrikeRows.StrikingTarget;

  /**
   * A strike's trunk turn laid on the trunk it enters with: the spine and the
   * chest each twist by a given share and keep their flexion and side bend, so
   * a guard's forward lean survives the punch.
   */
  export import StrikingTwist = AutoMovieMotionHumanStrikeRows.StrikingTwist;

  /**
   * What a planned strike decided, for audits and captures: the intended
   * landing offset (declared accuracy plus seeded scatter), the goal planned at
   * launch, how the reach came out and the second the weapon met a surface. An
   * audit compares a strike against this record, so a deliberately clumsy
   * strike still passes when it lands where it meant to.
   */
  export import StrikingRecord = AutoMovieMotionHumanStrikeRows.StrikingRecord;

  /**
   * A thing held in the hand as an action's effector: a blade whose point and
   * edge are aimed, or a firearm whose muzzle is aimed. The held prop is rigid
   * in the hand once the grip closes, so its working point, axis and edge are
   * read once at the action's start, from where the prop and the hand are
   * shown.
   */
  export import StrikingHeld = AutoMovieMotionHumanStrikeRows.StrikingHeld;

  /**
   * The stroke of a held tool, shared by every blade and firearm action: the
   * tool goes from where the hand holds it to a ready pose, along a path to its
   * decisive pose, stays there and returns, while the feet stay or the leading
   * foot steps or lunges. Its instants are `ready`, `strokeStart`, `stroke`,
   * `strokeEnd` and `relax`.
   */
  export import StrikingBlade = AutoMovieMotionHumanStrikeRows.StrikingBlade;

  /**
   * Whether the arm can hold a tool in a pose within the shoulder's, the
   * forearm's and the wrist's ranges, and the turn of the tool about its own
   * line where the action leaves that free. A pose the arm cannot reach is
   * refused when the plan is built.
   */
  export import StrikingRoll = AutoMovieMotionHumanStrikeRows.StrikingRoll;

  /**
   * How the body moves with a held tool's cut, thrust or presentation: the
   * leading foot, on the tool's side, steps or lunges ahead along a line and
   * comes back, and the pelvis follows part of the way. A stroke travels less
   * when its target is nearer.
   */
  export import StrikingAdvance = AutoMovieMotionHumanStrikeRows.StrikingAdvance;

  /**
   * The named strikes as laws to register in the performance's `laws`. Each
   * fixes the technique and the side of the law that owns it (`jab` and `cross`
   * are straight punches with the lead and the rear hand, for example) and
   * leaves the target and the accuracy to the composition.
   */
  export import Lexicon = AutoMovieMotionHumanStrikeRows.HumanStrike;

  /**
   * The armada preset for `footStrike`: capoeira's armada, a whole turn and
   * then the rear leg's straight sweep outward. Spread it into the chain's
   * `footStrike` parameters beside the target (`at`).
   */
  export import ARMADA = AutoMovieMotionHumanStrikePresets.ARMADA;

  /**
   * The axe kick preset for `footStrike`: an axe kick with the rear leg. Spread
   * it into the chain's `footStrike` parameters beside the target (`at`).
   */
  export import AXE_KICK = AutoMovieMotionHumanStrikePresets.AXE_KICK;

  /**
   * The back kick preset for `footStrike`: a back kick with the rear leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export import BACK_KICK = AutoMovieMotionHumanStrikePresets.BACK_KICK;

  /**
   * The backfist preset for `punch`: a backfist with the lead hand. Spread it
   * into the chain's `punch` parameters beside the target (`at`).
   */
  export import BACKFIST = AutoMovieMotionHumanStrikePresets.BACKFIST;

  /**
   * The chain punch preset for `punch`: a wing chun chain punch with the lead
   * hand, a vertical fist along the centreline. Spread it into the chain's
   * `punch` parameters beside the target (`at`).
   */
  export import CHAIN_PUNCH = AutoMovieMotionHumanStrikePresets.CHAIN_PUNCH;

  /**
   * The crescent kick preset for `footStrike`: a crescent kick with the rear
   * leg. Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export import CRESCENT_KICK = AutoMovieMotionHumanStrikePresets.CRESCENT_KICK;

  /**
   * The cross preset for `punch`: a straight punch with the rear hand. Spread
   * it into the chain's `punch` parameters beside the target (`at`).
   */
  export import CROSS = AutoMovieMotionHumanStrikePresets.CROSS;

  /**
   * The descending elbow preset for `closeStrike`: a descending elbow with the
   * rear arm. Spread it into the chain's `closeStrike` parameters beside the
   * target (`at`).
   */
  export import DESCENDING_ELBOW = AutoMovieMotionHumanStrikePresets.DESCENDING_ELBOW;

  /**
   * The hammerfist preset for `punch`: a hammerfist with the rear hand. Spread
   * it into the chain's `punch` parameters beside the target (`at`).
   */
  export import HAMMERFIST = AutoMovieMotionHumanStrikePresets.HAMMERFIST;

  /**
   * The headbutt preset for `closeStrike`: the forehead driven onto the target.
   * Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export import HEADBUTT = AutoMovieMotionHumanStrikePresets.HEADBUTT;

  /**
   * The hook kick preset for `footStrike`: a hook kick with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export import HOOK_KICK = AutoMovieMotionHumanStrikePresets.HOOK_KICK;

  /**
   * The horizontal elbow preset for `closeStrike`: a horizontal elbow with the
   * rear arm. Spread it into the chain's `closeStrike` parameters beside the
   * target (`at`).
   */
  export import HORIZONTAL_ELBOW = AutoMovieMotionHumanStrikePresets.HORIZONTAL_ELBOW;

  /**
   * The jab preset for `punch`: a straight punch with the lead hand. Spread it
   * into the chain's `punch` parameters beside the target (`at`).
   */
  export import JAB = AutoMovieMotionHumanStrikePresets.JAB;

  /**
   * The jumping side kick preset for `footStrike`: a jumping side kick with the
   * lead leg. Spread it into the chain's `footStrike` parameters beside the
   * target (`at`).
   */
  export import JUMPING_SIDE_KICK = AutoMovieMotionHumanStrikePresets.JUMPING_SIDE_KICK;

  /**
   * The lead hook preset for `punch`: a hook with the lead hand. Spread it into
   * the chain's `punch` parameters beside the target (`at`).
   */
  export import LEAD_HOOK = AutoMovieMotionHumanStrikePresets.LEAD_HOOK;

  /**
   * The lead knee preset for `knee`: a knee strike with the lead leg. Spread it
   * into the chain's `knee` parameters beside the target (`at`).
   */
  export import LEAD_KNEE = AutoMovieMotionHumanStrikePresets.LEAD_KNEE;

  /**
   * The lead uppercut preset for `punch`: an uppercut with the lead hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export import LEAD_UPPERCUT = AutoMovieMotionHumanStrikePresets.LEAD_UPPERCUT;

  /**
   * The leg sweep preset for `footStrike`: a leg sweep with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export import LEG_SWEEP = AutoMovieMotionHumanStrikePresets.LEG_SWEEP;

  /**
   * The meia-lua de frente preset for `footStrike`: capoeira's meia-lua de
   * frente, the rear leg's straight sweep inward across the front. Spread it
   * into the chain's `footStrike` parameters beside the target (`at`).
   */
  export import MEIA_LUA_DE_FRENTE = AutoMovieMotionHumanStrikePresets.MEIA_LUA_DE_FRENTE;

  /**
   * The palm heel preset for `punch`: a palm-heel strike with the rear hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export import PALM_HEEL = AutoMovieMotionHumanStrikePresets.PALM_HEEL;

  /**
   * The push kick preset for `kick`: a push kick with the lead foot. Spread it
   * into the chain's `kick` parameters beside the target (`at`).
   */
  export import PUSH_KICK = AutoMovieMotionHumanStrikePresets.PUSH_KICK;

  /**
   * The rear chain punch preset for `punch`: a wing chun chain punch with the
   * rear hand. Spread it into the chain's `punch` parameters beside the target
   * (`at`).
   */
  export import REAR_CHAIN_PUNCH = AutoMovieMotionHumanStrikePresets.REAR_CHAIN_PUNCH;

  /**
   * The rear hook preset for `punch`: a hook with the rear hand. Spread it into
   * the chain's `punch` parameters beside the target (`at`).
   */
  export import REAR_HOOK = AutoMovieMotionHumanStrikePresets.REAR_HOOK;

  /**
   * The rear knee preset for `knee`: a knee strike with the rear leg. Spread it
   * into the chain's `knee` parameters beside the target (`at`).
   */
  export import REAR_KNEE = AutoMovieMotionHumanStrikePresets.REAR_KNEE;

  /**
   * The rear uppercut preset for `punch`: an uppercut with the rear hand.
   * Spread it into the chain's `punch` parameters beside the target (`at`).
   */
  export import REAR_UPPERCUT = AutoMovieMotionHumanStrikePresets.REAR_UPPERCUT;

  /**
   * The rising elbow preset for `closeStrike`: a rising elbow with the rear
   * arm. Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export import RISING_ELBOW = AutoMovieMotionHumanStrikePresets.RISING_ELBOW;

  /**
   * The round kick preset for `kick`: a round kick with the rear leg. Spread it
   * into the chain's `kick` parameters beside the target (`at`).
   */
  export import ROUND_KICK = AutoMovieMotionHumanStrikePresets.ROUND_KICK;

  /**
   * The side kick preset for `footStrike`: a side kick with the lead leg.
   * Spread it into the chain's `footStrike` parameters beside the target
   * (`at`).
   */
  export import SIDE_KICK = AutoMovieMotionHumanStrikePresets.SIDE_KICK;

  /**
   * The spinning backfist preset for `closeStrike`: a spinning backfist with
   * the rear arm. Spread it into the chain's `closeStrike` parameters beside
   * the target (`at`).
   */
  export import SPINNING_BACKFIST = AutoMovieMotionHumanStrikePresets.SPINNING_BACKFIST;

  /**
   * The spinning elbow preset for `closeStrike`: a spinning elbow with the rear
   * arm. Spread it into the chain's `closeStrike` parameters beside the target
   * (`at`).
   */
  export import SPINNING_ELBOW = AutoMovieMotionHumanStrikePresets.SPINNING_ELBOW;

  /**
   * The spinning hook kick preset for `footStrike`: a spinning hook kick with
   * the rear leg. Spread it into the chain's `footStrike` parameters beside the
   * target (`at`).
   */
  export import SPINNING_HOOK_KICK = AutoMovieMotionHumanStrikePresets.SPINNING_HOOK_KICK;

  /**
   * The stomp preset for `footStrike`: a stomp with the rear leg onto a
   * floor-level target. Spread it into the chain's `footStrike` parameters
   * beside the target (`at`).
   */
  export import STOMP = AutoMovieMotionHumanStrikePresets.STOMP;

  /**
   * The switch kick preset for `kick`: a round kick with the lead leg. Spread
   * it into the chain's `kick` parameters beside the target (`at`).
   */
  export import SWITCH_KICK = AutoMovieMotionHumanStrikePresets.SWITCH_KICK;

  /**
   * The teep preset for `kick`: a push kick with the rear foot. Spread it into
   * the chain's `kick` parameters beside the target (`at`).
   */
  export import TEEP = AutoMovieMotionHumanStrikePresets.TEEP;
}
