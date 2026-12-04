import { test_engine_physics_gjk_projection_filter as verify } from "../../../../../packages/engine/src/internal/physical-shape/gjk/test_engine_physics_gjk_projection_filter.test";

/**
 * Preserve first support and the directed enclosure for dense, flat cores.
 *
 * Scenarios:
 *
 * 1. A 3-4-5 support plane admits exact floor equality and retains its first tie.
 * 2. A vertex whose rounded projection ties can still lower the certified plane.
 * 3. A half-spacing radius gives the exact predecessor at four binades.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the support order, cancellation and binary64 boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification The cases exercise live and fixed public pair readers with dense typed hulls and singleton cores.
 * @evidence contracts/development/testing.md#independent-expectations The plane equation, the first vertex norm and half-spacing subtraction independently determine the endpoints.
 */
export function test_engine_physics_gjk_projection_filter(): void {
  verify();
}
