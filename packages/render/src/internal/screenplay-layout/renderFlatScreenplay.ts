import type { IAutoMovieScript } from "@automovie/interface";

/**
 * A treeless script as its logline, theme and ordered beat summaries.
 */
export function renderFlatScreenplay(
  script: Pick<IAutoMovieScript, "logline" | "theme" | "beats">,
): string {
  const lines: string[] = [
    `LOGLINE: ${script.logline}`,
    `THEME: ${script.theme}`,
  ];
  for (const beat of script.beats) {
    lines.push("", `BEAT, ${beat.name}`, beat.summary);
  }
  return `${lines.join("\n")}\n`;
}
