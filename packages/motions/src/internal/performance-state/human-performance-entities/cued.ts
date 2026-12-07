import type { IGiven } from "./IGiven";

/**
 * The subjects given a cue, in the order of their first ones.
 */
export function cued(cues: readonly IGiven[]): readonly string[] {
  return [...new Set(cues.map(({ subject }: IGiven): string => subject))];
}
