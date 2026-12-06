import type { IKnot } from "./IKnot";

/**
 * The load from one support boundary to the next.
 */
export function prepareSegment(
  from: IKnot,
  to: IKnot,
  ease: (u: number) => number,
): (t: number) => number {
  if (from.right === to.right) return (): number => from.right;
  const span: number = to.time - from.time;
  const change: number = to.right - from.right;
  return (t: number): number =>
    from.right + change * ease((t - from.time) / span);
}
