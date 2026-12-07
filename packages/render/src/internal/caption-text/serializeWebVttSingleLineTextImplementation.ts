import { escapeWebVttText } from "./escapeWebVttText";
import { WEBVTT_SINGLE_LINE_CONTROLS } from "./WEBVTT_SINGLE_LINE_CONTROLS";

/**
 * Serialize annotation text, such as a `<v>` speaker name, that must stay on
 * one WebVTT line.
 *
 * Every C0 control, tab and line terminators included, and DEL becomes one
 * space, then `&`, `<` and `>` are escaped, so the annotation can neither break
 * the cue line nor close its tag early. Identifiers use
 * `AutoMovieRenderCaption.serializeWebVttIdentifier` instead, because WebVTT gives them no
 * escape.
 */
export function serializeWebVttSingleLineTextImplementation(
  value: string,
): string {
  return escapeWebVttText(value.replace(WEBVTT_SINGLE_LINE_CONTROLS, " "));
}
