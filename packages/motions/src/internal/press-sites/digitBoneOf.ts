import type {
  AutoMovieHumanDigit,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** The digit chain name of a digit surface. */
export function digitBoneOf(
  side: "left" | "right",
  surface: IAutoMovieMotionHumanHand.DigitSurface,
): AutoMovieHumanDigit {
  const name: string = surface.slice(0, -3);
  const capital: string = `${name[0]!.toUpperCase()}${name.slice(1)}`;
  return `${side}${capital}` as AutoMovieHumanDigit;
}
