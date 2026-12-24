import type { ILooseCut } from "./ILooseCut";

/** Write a tear along something that two cells share, by its corners. A point of a cord stands there twice. */
export function cutAlong(
  [a, b, c]: readonly number[],
  second: number,
): ILooseCut {
  return {
    from: { point: a },
    to: { point: b },
    ...(c === undefined ? {} : { also: { point: c } }),
    second,
    statement: -1,
  };
}
