import { HumanPrecisionSport as HumanPrecisionSportSource } from "../lexicon/internal/HumanPrecisionSport";
import { HumanSportSwing as HumanSportSwingSource } from "../lexicon/internal/HumanSportSwing";
import { PrecisionStrokeForms as PrecisionStrokeFormsSource } from "../lexicon/internal/PrecisionStrokeForms";
import { HUMAN_SWING_BUNT } from "../lexicon/presets/HUMAN_SWING_BUNT";
import { HUMAN_SWING_PUTT } from "../lexicon/presets/HUMAN_SWING_PUTT";
import { HUMAN_SWING_SPIKE } from "../lexicon/presets/HUMAN_SWING_SPIKE";
import { AutoMovieMotionHumanBaseball as baseballLaw } from "../sport/internal/AutoMovieMotionHumanBaseball";
import { AutoMovieMotionHumanRacket as racketLaw } from "../sport/internal/AutoMovieMotionHumanRacket";

/**
 * Swinging an implement at a ball: every bat, racket, club, stick, cue and
 * bare-hand stroke at a real ball is a precision stroke (`PrecisionSport`),
 * which meets the ball with the implement's working point.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `baseball`: Baseball and softball positions without the bat's swing or the
 *   pitch: the catcher's crouch, fielding a ground ball, and the batting stance
 *   with its load.
 * - `racket`: Racket stroke dispatch and the original solo racket or golf
 *   positions.
 *
 * Presets, kept only for the scenes that still call the three blade-work rows
 * (`SportSwing`); use the precision strokes instead:
 *
 * - `BUNT`: the bunt's guard and grip; use `PrecisionSport.baseballBunt`.
 * - `PUTT`: the putt's line and grip; use `PrecisionSport.golfPutt`.
 * - `SPIKE`: the spike's line; use `PrecisionSport.volleyballSpike`.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `SportSwing`: The bunt, putt and spike as blade-work rows, kept only for
 *   the scenes that still call them; their successors are precision strokes.
 * - `PrecisionSport`: Bound sporting strokes for baseball (the hit, the checked
 *   swing and the bunt), cricket, tennis (forehand, both backhands, volley and
 *   smash), golf, pool and volleyball.
 * - `PrecisionStrokeForms`: The precision stroke families: each row's fixed
 *   geometry, registered as the row is made (`createPrecisionSportStroke`), and
 *   the address each one is played from.
 *
 * A member here is the shipped law or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. Each stroke's parameters are declared by
 * {@link IAutoMovieMotionHumanLexiconPrecisionSportParams} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanSwing {
  /**
   * Baseball and softball positions without the bat's swing or the pitch : the
   * catcher's crouch, fielding a ground ball, and the batting stance with its
   * load. The glove hand is the left; no glove or bat is held.
   *
   * - Catcher's crouch: the hips sink to a half squat (`exercise.drop`,
   *   provisional for a catcher) with the trunk pitched 20 degrees, the glove
   *   presented palm forward 0.6 of the arm ahead of the crouched chest and the
   *   protected throwing fist behind the right leg (Baseball Canada, Playing
   *   Catcher, part 1,
   *   https://baseball.ca/?alias=playing-catcher-part-1&lang=english).
   * - Ground ball: a squat to parallel thighs with the trunk inclined, the spine
   *   taking what the folded hips leave the pelvis
   *   (`AutoMovieMotionHumanTrunk.sunk`), until the shoulders stand where the
   *   reaching arm takes the glove, which stands on its fingertips on the floor
   *   0.3 of the arm ahead of them, open forward and up, the throwing hand
   *   above it to cover the ball (provisional places).
   * - Batting stance: the left foot steps out to two shoulder widths, the knees
   *   give 3 % of the stature, both fists stacked on the implied bat's handle
   *   `HANDS` of the arm ahead of the right shoulder; the load at the stroke
   *   draws the hands a tenth of the arm back (provisional; the load precedes
   *   the stride, Welch et al. 1995).
   *
   * Each is a phrase: into the position in 0.8 s, held, and back to standing in
   * 0.8 s (provisional).
   *
   * The swing, the checked swing and the bunt at a real pitch are precision
   * strokes (`PrecisionSport.baseballHit`, `baseballCheckSwing`,
   * `baseballBunt`); the pitch is a row of the throw law. Not drafted: the
   * catcher's throw and base running slides.
   */
  export import baseball = baseballLaw;

  /**
   * Racket stroke dispatch and the original solo racket or golf positions. The
   * following positions use an implied handle.
   *
   * - Ready position: the feet step in sequence to two shoulder widths, the
   *   pelvis lowers by 4 % of stature and the trunk leans 15 degrees, the
   *   racket hand on the handle at waist height before the body and the other
   *   hand a hand ahead on the throat (provisional places).
   * - Split step: from the ready position's width, a small hop of 3 % of the
   *   stature (provisional) in 0.3 s, landing a quarter shoulder width wider on
   *   each side, the step that precedes every stroke (Elliott et al. 1986 place
   *   it before the serve's backswing; here before any stroke).
   * - Golf address: the trunk hinges 35 degrees at the hips over slightly flexed
   *   knees (provisional), the two hands together on the grip hanging `HANG` of
   *   the arm below the shoulders, and the waggle moves them a twentieth of the
   *   arm forward and back twice.
   *
   * Each is a phrase: into the position in 0.6 s, the stroke (the hop or the
   * waggle), held, and back in 0.6 s.
   *
   * Court strokes delegate to `courtStroke`, which can read a previously held
   * racket's frame and targets a timed contact.
   */
  export import racket = racketLaw;

  /**
   * The bunt's guard and grip, spread into the guard's parameters. Kept only
   * for the scenes that still call `bunt`; use `PrecisionSport.baseballBunt`.
   */
  export const BUNT: typeof HUMAN_SWING_BUNT = HUMAN_SWING_BUNT;

  /**
   * The putt's line and grip, spread into the cut's parameters. Kept only for
   * the scenes that still call `putt`; use `PrecisionSport.golfPutt`.
   */
  export const PUTT: typeof HUMAN_SWING_PUTT = HUMAN_SWING_PUTT;

  /**
   * The spike's line, spread into the cut's parameters. Kept only for the
   * scenes that still call `spike`; use `PrecisionSport.volleyballSpike`.
   */
  export const SPIKE: typeof HUMAN_SWING_SPIKE = HUMAN_SWING_SPIKE;

  /**
   * The bunt, putt and spike as blade-work rows, kept only for the scenes that
   * still call them. Each has a precision stroke as its successor
   * (`baseballBunt`, `golfPutt`, `volleyballSpike`), which meets the real ball
   * with the implement; the scenes' rewrite retires these rows with their
   * calls.
   */
  export import SportSwing = HumanSportSwingSource;

  /**
   * Bound sporting strokes for baseball, cricket, tennis, golf, pool and
   * volleyball. A row uses the implement's named contact, or the bare palm for
   * volleyball, with the ball participating in the shared prop timeline.
   * Studies inform the distinction between full swings and short smooth
   * strokes: Welch et al. 1995 (PMID 8580946), Stuelcken et al. 2005 (PMID
   * 15807374), Walsh et al. 2024 (ISBS 42.265), Robbins et al. 2025
   * (doi:10.3390/bioengineering12010069) and Haar et al. 2020
   * (doi:10.1038/s41598-020-76805-9). Neutral lengths, angles and timing in
   * this first pass are provisional. Stance and approach are composed
   * separately.
   */
  export import PrecisionSport = HumanPrecisionSportSource;

  /**
   * The precision stroke families: each row's fixed geometry, registered as the
   * row is made (`createPrecisionSportStroke`), and the address each one is
   * played from.
   *
   * The address is where the striker stands for a stroke to meet its ball: the
   * grip lies where the implement, as the hand holds it, puts its working point
   * on the contact with its face toward the shot (the bare hand's palm on the
   * contact itself), and the striking shoulder (both shoulders' middle for a
   * two-handed grip) lies within the arm's reach of the grip, on the line the
   * implement continues, so the arm and the implement meet the ball as one
   * lever, the arm-and-club model of the swing (Cochran and Stobbs 1968, The
   * Search for the Perfect Swing). From there the stance moves to the nearest
   * place where the arm planner finds the stroke's contact pose clear of the
   * body (`fitClearArmPose`). The family's stance is the facing the caller
   * stands the striker at. A take or a staging places its striker there; a
   * scene that needs an approach walks to it first. The stroke itself never
   * steps.
   */
  export import PrecisionStrokeForms = PrecisionStrokeFormsSource;
}
