import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/**
 * Rest at a knot.
 */
export function prepareHumanKnotTrajectoryRest(
  position: readonly number[],
  zero: readonly number[],
): {
  position: () => number[];
  state: () => IHumanQuinticSegmentState;
} {
  return {
    position: (): number[] => [...position],
    state: (): IHumanQuinticSegmentState => ({
      position: [...position],
      velocity: [...zero],
      acceleration: [...zero],
      jerk: [...zero],
    }),
  };
}
