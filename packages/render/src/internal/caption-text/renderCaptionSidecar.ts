import type { IAutoMovieCaptionSidecar } from "@automovie/interface";

/** Write indented JSON with one terminal newline. */
export function renderCaptionSidecar(
  sidecar: IAutoMovieCaptionSidecar,
): string {
  return `${JSON.stringify(sidecar, null, 2)}\n`;
}
