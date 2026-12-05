/*
 * The precision stroke families: each row's fixed geometry, registered as the
 * row is made (`createPrecisionSportStroke`), and the address each one is
 * played from.
 *
 * The address is where the striker stands for a stroke to meet its ball: the
 * grip lies where the implement, as the hand holds it, puts its working point
 * on the contact with its face toward the shot (the bare hand's palm on the
 * contact itself), and the striking shoulder (both shoulders' middle for a
 * two-handed grip) lies within the arm's reach of the grip, on the line the
 * implement continues, so the arm and the implement meet the ball as one lever,
 * the arm-and-club model of the swing (Cochran and Stobbs 1968, The Search for
 * the Perfect Swing). From there the stance moves to the nearest place where
 * the arm planner finds the stroke's contact pose clear of the body
 * (`fitClearArmPose`). The family's stance is the facing the caller stands the
 * striker at. A take or a staging places its striker there; a scene that needs
 * an approach walks to it first. The stroke itself never steps.
 */
/**
 * Fixed geometry and provisional neutral timing for one stroke. Angles are
 * degrees, timing is seconds, and a linear draw is in forearm lengths.
 */
export interface IPrecisionStrokeFormsForm {
  /**
   * Implement's active working affordance.
   */
  point: string;

  /**
   * Working shaft direction at impact, down from horizontal. A cue points
   * along the shot.
   */
  down: number;

  /**
   * Angular travel to and through the strike for the swinging rows.
   */
  sweep: number;

  /**
   * Backward and forward travel for short linear rows.
   */
  draw: number;

  /**
   * Trunk turn toward the shot during the swing.
   */
  turn: number;

  /**
   * The outgoing ball's inclination above horizontal.
   */
  loft: number;

  /**
   * Neutral time between action start and strike.
   */
  impact: number;

  /**
   * The backswing's time over the forward swing's (`clock`); `TEMPO` when
   * absent.
   */
  tempo?: number;

  /**
   * A stroke that uses the racket hand without fixing the free hand to its
   * handle.
   */
  oneHand?: true;

  /**
   * A backhand: the ball is met on the side away from the striking hand,
   * the other shoulder leading, so the implement's reach and the trunk's
   * turn are the forehand's mirrored (`handed`).
   */
  backhand?: true;

  /**
   * A checked swing: the share of the swing's path the stroke is arrested
   * at, in (0, 1). The implement never reaches the ball, so the stroke
   * measures no contact and launches nothing.
   */
  check?: number;

  /**
   * A stroke whose striking surface is the bare hand: no implement is held.
   */
  bare?: true;
}
