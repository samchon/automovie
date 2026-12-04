import { test_engine_motion_frame as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_frame.test";

/**
 * `AutoMovieEngineMotionFrame` evaluates entity frame targets at film seconds
 * with their velocity, angular velocity and acceleration, as pure functions.
 *
 * Scenarios:
 *
 * 1. A `world` target is its own transform, with every derivative zero.
 * 2. A root on a circle of radius `R` at rate `ω`, turning about `−Y` with its
 *    heading, and with no analytic rate: the central differences give the
 *    tangential speed `Rω`, the centripetal acceleration `Rω²` toward the
 *    centre and the angular velocity `−ω ŷ`, within the central
 *    differences' error bounds at the plan step.
 * 3. An offset in `of` axes rides the turning root: its position is the root's
 *    plus the rotated offset, and its velocity adds `ω × r` (closed form, here
 *    `(R + d) ω` tangentially for an offset `d` along the radius).
 * 4. An offset in `world` axes of a root whose reader answers `rate` keeps the
 *    reader's derivatives exactly and translates the frame along world axes
 *    only. A link and a site read through their own reader members, and a
 *    target without `entity` names the scope's actor.
 * 5. Reads are order-independent: a shuffled, repeated read sequence returns the
 *    same samples as a sequential one.
 */
export function test_engine_motion_frame(): void {
  verify();
}
