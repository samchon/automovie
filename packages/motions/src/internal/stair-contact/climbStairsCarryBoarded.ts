import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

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

/**
 * What `boarded` reads: the entry ankles and the ankle's own height.
 */
interface IClimbStairsCarryBoarding {
  /**
   * The entry's feet.
   */
  entry: IClimbStairsCarryBoardingEntry;

  /**
   * The body's ankle height.
   */
  body: IClimbStairsCarryBoardingBody;
}

/** The `entry` of `IBoarding`. */
interface IClimbStairsCarryBoardingEntry {
  /**
   * Each foot's ankle.
   */
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle">
  >;
}

/** The `body` of `IBoarding`. */
interface IClimbStairsCarryBoardingBody {
  measure: Pick<IAutoMovieBodyMeasure, "ankleHeight">;
}

/**
 * How far above the world floor a standing ankle's own height may lie and
 * still stand on it, metres (provisional: a sole's give).
 */
const CLIMB_STAIRS_CARRY_FLOOR: number = 0.02;
