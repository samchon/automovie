import type { ILooseLever } from "./ILooseLever";

/**
 * Whether a point or a body of a touch gets its force.
 *
 * @param share Its share, below 0 for the second side.
 */
export function answersPush(
  { still }: Pick<ILooseLever, "still">,
  share: number,
): boolean {
  return still === null || share > 0 === (still === 1);
}
