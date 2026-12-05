import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The grip window that keeps a prop in a hand between two shares of the
 * action, as the performance attaches a held prop to its hand.
 */
export function humanCustodyGrip(
  side: AutoMovieHumanSide,
  prop: string,
  start: number,
  end: number,
  followDisplayedHand?: true,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Hand`,
    kind: "grip",
    start,
    end,
    support: {
      kind: "prop",
      subject: prop,
      ...(followDisplayedHand === undefined ? {} : { followDisplayedHand }),
    },
  };
}
