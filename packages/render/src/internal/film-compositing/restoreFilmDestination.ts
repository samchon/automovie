import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import { appendRenderFailures } from "../render-modes/appendRenderFailures";
import { throwRenderFailures } from "../render-modes/throwRenderFailures";

/** Attempt both renderer writes, allocating failure storage only on error. */
export function restoreFilmDestination(
  renderer: IAutoMovieRenderFilmIndirectRenderer,
  target: THREE.WebGLRenderTarget | null,
  autoClear: boolean,
  failures?: unknown[],
): void {
  try {
    renderer.setRenderTarget(target);
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  try {
    renderer.autoClear = autoClear;
  } catch (error) {
    appendRenderFailures(failures ??= [], error);
  }
  if (failures !== undefined) throwRenderFailures(failures);
}
