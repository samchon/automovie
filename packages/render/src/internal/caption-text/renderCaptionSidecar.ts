import type { IAutoMovieCaptionSidecar } from "@automovie/interface";

/**
 * Serialize a caption sidecar as indented JSON followed by one newline.
 *
 * @param sidecar The planned caption sidecar.
 * @returns Its stable JSON representation.
 */
export function renderCaptionSidecar(
  sidecar: IAutoMovieCaptionSidecar,
): string {
  return `${JSON.stringify(sidecar, null, 2)}\n`;
}
