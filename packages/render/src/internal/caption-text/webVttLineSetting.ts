import type { IFilmCaptionCue } from "./IFilmCaptionCue";

/**
 * Map the authored edge to a snapped line, with automatic placement for legacy
 * cues.
 */
export function webVttLineSetting(
  cue: Pick<IFilmCaptionCue, "id" | "placement">,
): string {
  switch (cue.placement) {
    case undefined:
      return "";
    case "top":
      return " line:0";
    case "bottom":
      return " line:-1";
    default:
      throw new Error(`Caption cue "${cue.id}" has an unsupported placement.`);
  }
}
