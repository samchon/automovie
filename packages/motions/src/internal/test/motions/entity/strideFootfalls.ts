import type { IAutoMovieMotionMovement } from "@automovie/interface";
import assert from "node:assert/strict";

import { playMovement } from "./playMovement";

/**
 * The stride a movement publishes, played on a bare body.
 *
 * @param movement The movement.
 * @returns The seconds of a stride, and each foot's touchdown and duty as shares of it.
 */
export function strideFootfalls(movement: IAutoMovieMotionMovement): {
  period: number;
  feet: Record<string, readonly [touchdown: number, duty: number]>;
} {
  const moved = playMovement(movement);
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const cycle = moved.value.bodies[0]!.cycles.find(({ name }) => name === "stride");
  assert.ok(cycle !== undefined, "no stride is published");
  const round = (share: number): number => Math.round(share * 1e9) / 1e9;
  return {
    period: round(cycle.period(0.5)),
    feet: Object.fromEntries(cycle.footfalls(0.5).map(({ effector, touchdown, duty }) => [effector, [round(touchdown), round(duty)]])),
  };
}
