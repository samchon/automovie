import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTouchContacts,
} from "@automovie/interface";

import type { ICarried } from "./ICarried";

/**
 * The declared rests of both arms, its side exchanged when the left hand leads,
 * read from the list once.
 */
export function restsOf(
  rests: readonly IAutoMovieMotionHumanTouchContacts.IDeclared[] | undefined,
  first: AutoMovieHumanSide,
): ICarried {
  const carried: ICarried = { first: [], other: [] };
  for (const r of rests ?? [])
    (r.hand === "first" ? carried.first : carried.other).push({
      part: r.part,
      on:
        first === "right"
          ? r.on
          : r.on.startsWith("left")
            ? `right${r.on.slice(4)}`
            : r.on.startsWith("right")
              ? `left${r.on.slice(5)}`
              : r.on,
    });
  return carried;
}
