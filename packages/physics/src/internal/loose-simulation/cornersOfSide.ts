import type { ILooseMesh } from "./ILooseMesh";

/** List the corners of a side: one point twice in a cord, two in a sheet, three in a volume. */
export function cornersOfSide(
  { a, b, c }: Pick<ILooseMesh.ISide, "a" | "b" | "c">,
): readonly number[] {
  return c === undefined ? [a, b] : [a, b, c];
}
