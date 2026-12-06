import type { IInput } from "./IInput";

/**
 * Whether a track reads an input at a film second.
 */
export function live({ spans }: IInput, t: number): boolean {
  return spans.some(
    ({ start, end }: { start: number; end: number }): boolean =>
      start <= t && t < end,
  );
}
