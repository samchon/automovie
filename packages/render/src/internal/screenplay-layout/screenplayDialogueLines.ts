import type { IAutoMovieDialogueLine } from "@automovie/interface";

/**
 * A dialogue line as its speaker indented sixteen spaces and its text indented
 * eight, with `[t=<seconds>s]` before an anchored line.
 */
export function screenplayDialogueLines(
  line: IAutoMovieDialogueLine,
): string[] {
  const anchor: string = line.anchor === null ? "" : `[t=${line.anchor}s] `;
  return [
    `${" ".repeat(16)}${line.speaker.toUpperCase()}`,
    `${" ".repeat(8)}${anchor}${line.text}`,
  ];
}
