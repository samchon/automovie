import type {
  AutoMovieHumanSide,
  IAutoMovieCoordinateReference,
} from "@automovie/interface";
import type {
  AutoMovieMotionClosing,
  IAutoMovieMotionBend,
} from "@automovie/motions";

/**
 * Digits of a hand that close on a body until each segment touches it, and open again as the
 * hold ends.
 *
 * Only the open hand is stated. Where the digits come to lie follows from the thing.
 */
export function sdkGrasp(
  { person, side, on, digits, open }: sdkGrasp.IProps,
): AutoMovieMotionClosing.IGrasp {
  const bend = (digit: string, joint: string): IAutoMovieCoordinateReference => ({
    body: person,
    of: `${side}${digit}${joint}`,
    axis: "flexion",
  });
  const [first, ...others] = digits.flatMap((
    digit,
  ): readonly AutoMovieMotionClosing.IClose.IMember[] => {
    const [base, middle, end] = jointsOf(digit);
    const member = (
      segment: string,
      by: AutoMovieMotionClosing.IClose.IMember["by"],
    ): AutoMovieMotionClosing.IClose.IMember =>
      ({ solid: { body: person, part: `${side}${digit}${segment}` }, by, later: 0, spread: 0.015 });
    return [member(middle, [bend(digit, base), bend(digit, middle)]), member(end, [bend(digit, end)])];
  });
  const opened = digits.flatMap((digit): readonly IAutoMovieMotionBend[] => jointsOf(digit).map((
    joint,
    index,
  ) =>
    ({ coordinate: bend(digit, joint), value: OPEN[open][digit === "Thumb" ? "thumb" : "finger"][index]!, spread: 3 })));
  const bends = [opened[0]!, ...opened.slice(1)] as const;
  return {
    on: { bodies: [on] },
    opens: bends,
    members: [first!, ...others],
    depth: 0.002,
    parts: { bends, begins: 0.15, solid: 0.05 },
  };
}
/** What a grasp is told. */
export declare namespace sdkGrasp {
  /** Which hand closes on what. */
  export interface IProps {
    readonly person: string;
    readonly side: AutoMovieHumanSide;

    /** The body that is grasped. */
    readonly on: string;
    readonly digits: readonly [IDigit, ...IDigit[]];

    /** The hand before it closes: round a cup, or a finger's breadth between thumb and index. */
    readonly open: "cupped" | "pinched";
  }

  /** A digit of a hand. */
  export type IDigit = "Thumb" | "Index" | "Middle" | "Ring" | "Little";
}

/** Degrees at the three joints from the hand to the tip. */
const OPEN = {
  cupped: { thumb: [10, 15, 15], finger: [20, 30, 20] },
  pinched: { thumb: [20, 25, 25], finger: [40, 50, 30] },
} as const;

function jointsOf(digit: sdkGrasp.IDigit): readonly [string, string, string] {
  return digit === "Thumb"
    ? ["Metacarpal", "Proximal", "Distal"]
    : ["Proximal", "Intermediate", "Distal"];
}
