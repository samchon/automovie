import { test_engine_physics_simulation_steps as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_simulation_steps.test";

/**
 * `AutoMovieEnginePhysicalStepPlanner.plan(start, film steps, cadence)` gives the steps a
 * dynamic run performs after the one it resumes from, and the snapshots after
 * each multiple of the cadence among them.
 *
 * Scenarios:
 *
 * 1. A fresh 30-step run every 10 performs 30 steps and snapshots after 10, 20 and
 *    30.
 * 2. A 25-step film every 10 snapshots after 10 and 20, not after its last step; a
 *    10-step film every 10 after 10; a 5-step film every 10 never.
 * 3. A run resumed at 20 every 10 performs 10 steps and snapshots after 30 only.
 * 4. A run resumed at 24 every step performs 6 steps and snapshots 25 to 30.
 * 5. A run resumed at the film's end performs no step and no snapshot.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines which intervals run after resume and which completion ticks are snapshots for a fixed cadence.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the planner on fresh, resumed and already complete ranges with cadence 10 or 1.
 * @evidence contracts/development/testing.md#independent-expectations Counting ticks gives snapshots 10, 20 and 30 for a fresh 30-step run, only 30 after resume at 20, and none for a completed run.
 */
export function test_engine_physics_simulation_steps(): void {
  verify();
}
