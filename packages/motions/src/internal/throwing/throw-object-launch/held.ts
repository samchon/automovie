import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The grip window that carries a thrown prop in the throwing hand from the
 * throw's start to its release; none for an empty-handed throw.
 * Parameter prop: The thrown prop, or undefined.
 * Parameter side: The throwing hand.
 * Parameter release: The release's share of the throw.
 * Returns: The window, or none.
 */
export function held(
  prop: string | undefined,
  side: AutoMovieHumanSide,
  release: number,
): IAutoMovieMotionHumanContactWindow[] {
  return prop === undefined
    ? []
    : [
        {
          part: `${side}Hand`,
          kind: "grip",
          start: 0,
          end: release,
          support: { kind: "prop", subject: prop },
        },
      ];
}
