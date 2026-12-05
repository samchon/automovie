import type { IGiven } from "./IGiven";

/**
 * The subjects given a cue, in the order of their first ones.
 */
export function cued(cues: readonly IGiven[]): readonly string[] {
  return cues
    .map(({ subject }: IGiven): string => subject)
    .filter(
      (subject: string, i: number, all: readonly string[]): boolean =>
        all.indexOf(subject) === i,
    );
}
