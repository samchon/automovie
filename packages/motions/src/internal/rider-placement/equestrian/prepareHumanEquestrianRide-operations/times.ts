import type { IAutoMovieScheduleCue } from "@automovie/interface";

import type { Context } from "./Context";

/**
 * Read unique, finite local seconds once from an authored cue track.
 */
export function times(context: Context, id: string): readonly number[] {
  return context
    .cue(id)
    .map((cue: IAutoMovieScheduleCue): number => cue.time - context.offset)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (value: number, index: number, list: readonly number[]): boolean =>
        index === 0 || value !== list[index - 1],
    );
}
