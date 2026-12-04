import { test_engine_motion_stack as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_stack.test";

/**
 * The stack orders scalar modifiers by stage and list order. Each writer
 * moves the pose toward its output by the modifier's influence.
 *
 * Scenarios:
 *
 * 1. `order` puts the stages in run order and keeps the list order within a stage:
 *    layer-a, aim, layer-b, warp give warp, aim, layer-a, layer-b.
 * 2. `weight` is 0 outside the window, the peak on the plateau, half the peak at a
 *    ramp's midpoint, and the peak at once where a ramp is 0.
 * 3. `apply` blends each output by its weight in run order: from 1, a full
 *    set-to-5 then a half-weight add-4 give 5 + 0.5·4 = 7; with `count` 1 only
 *    the first runs (5); a modifier of weight 0 is never written.
 * 4. An empty influence stays off, and the later window owns a shared edge.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the order, the weight's values and the blend.
 * @evidence contracts/development/testing.md#behavioral-verification Orders, weighs and applies probe modifiers on a scalar pose.
 * @evidence contracts/development/testing.md#independent-expectations The expected numbers are the probes' arithmetic weighted by hand; the ramp midpoint is one half by the minimum-jerk profile's symmetry.
 */
export function test_engine_motion_stack(): void {
  verify();
}
