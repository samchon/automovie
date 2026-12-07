import type { IClimbStairsCarryBoarding } from "./climb-stairs-carry-boarded/IClimbStairsCarryBoarding";
import { CLIMB_STAIRS_CARRY_FLOOR } from "./climb-stairs-carry-boarded/CLIMB_STAIRS_CARRY_FLOOR";

/*
 * Companions of prepareClimbStairsCarry.
 */

/**
 * Whether the body already stands on the moving prop at the climb's start, a
 * rider on an escalator's steps rather than one boarding from the floor: its
 * feet stand raised off the world floor, which only the prop beneath them
 * holds up.
 * Parameter context: The action's context.
 * Returns: Whether the feet stand above the world floor.
 */
export function climbStairsCarryBoarded({
  entry: { feet },
  body,
}: IClimbStairsCarryBoarding): boolean {
  const floor: number = body.measure.ankleHeight + CLIMB_STAIRS_CARRY_FLOOR;
  return feet.left.ankle.y > floor && feet.right.ankle.y > floor;
}
