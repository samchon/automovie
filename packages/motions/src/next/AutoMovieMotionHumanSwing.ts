import { AutoMovieMotionHumanBaseball as baseballLaw } from "../sport/internal/AutoMovieMotionHumanBaseball";
import { AutoMovieMotionHumanRacket as racketLaw } from "../sport/internal/AutoMovieMotionHumanRacket";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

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
 * A member here is the shipped law or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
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
  export const baseball: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBaseball.IParams> =
    baseballLaw;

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
  export const racket: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRacket.IParams> =
    racketLaw;
}
