import type { IAutoMovieMotionHumanSword } from "@automovie/interface";

/*
 * Blade work with the blade as the effector: the cut on the eight lines, and
 * what every blade action shares. `HumanSwordThrust` holds the thrust,
 * `HumanSwordGuard` the guards and `HumanSwordParry` the parry.
 *
 * The blade is a prop the hand already holds (`AutoMovieMotionHumanObject.prop` of a sword,
 * then `pickUp` by its grip); the law reads its point and edge from the prop's
 * `point` and `edge` affordances as the hand holds them and aims those. With no
 * blade named the hand itself is aimed, and with no target a place at the
 * blade's reach ahead stands in, so every action also plays as a solo drill.
 *
 * Cuts are named by the side they come from (Meyer's cutting diagram, 1570:
 * descending, rising, horizontal and vertical lines; decision 8). `HumanBlade`
 * names rows of these in a tradition's words.
 *
 * A cut or a thrust that a parry is to meet is declared `parried`: it stops
 * short of its target at its decisive instant, where the parry's blade meets
 * it. The outcome is the author's, never the geometry's.
 *
 * First pass: the target is read once, at the start; a body does not stop the
 * blade; binds, winds and redirection are not planned; the chambers and the
 * stand-in target are the body's own measures, and `SWING`, `CONE`, `REACH` and
 * the cut's speed are provisional.
 */
/**
 * Where each cut comes from, across the line to the target: `out` and `up`
 * parts of a unit direction.
 */
export const HUMAN_SWORD_LINES: Readonly<
  Record<IAutoMovieMotionHumanSword.Line, readonly [number, number]>
> = {
  above: [0, 1],
  aboveForehand: [Math.SQRT1_2, Math.SQRT1_2],
  forehand: [1, 0],
  belowForehand: [Math.SQRT1_2, -Math.SQRT1_2],
  below: [0, -1],
  belowBackhand: [-Math.SQRT1_2, -Math.SQRT1_2],
  backhand: [-1, 0],
  aboveBackhand: [-Math.SQRT1_2, Math.SQRT1_2],
};
