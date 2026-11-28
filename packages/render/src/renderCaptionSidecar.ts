import type { IAutoMovieCaptionSidecar } from "@automovie/interface";

/*
 * Serialize a caption sidecar for the host to write: two-space indented JSON in
 * declaration order, followed by one newline.
 */
export function renderCaptionSidecar(
  sidecar: IAutoMovieCaptionSidecar,
): string {
  return `${JSON.stringify(sidecar, null, 2)}\n`;
}
