import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A swing's prepared constant.
 * Parameter value: The constant, if it is prepared.
 * Parameter side: The swinging foot.
 * Parameter off: The swing's toe-off.
 * Returns: Its constant.
 */
export function prepared<T>(
  value: T | undefined,
  side: AutoMovieHumanSide,
  off: number,
): T {
  if (value === undefined)
    throw new Error(
      `walkLocomoteGround: the ${side} swing from ${off} s is not prepared.`,
    );
  return value;
}
