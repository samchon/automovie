import type { IHumanRetiming } from "../action-admission/IHumanRetiming";

/**
 * A datum with a window in seconds, moved in time.
 */
export function retimeHumanSpan<Span extends { start: number; end: number }>(
  span: Span,
  { offset, scale }: IHumanRetiming,
): Span {
  return {
    ...span,
    start: offset + scale * span.start,
    end: offset + scale * span.end,
  };
}
