import type * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";

/**
 * Run one render of a layer with the scene's backdrop left undrawn when the
 * picture is transparent, restoring it afterwards even on failure.
 *
 * The backdrop is held out around each render rather than once per call, so a
 * placement that sets the backdrop, as a shot of another set may, never draws
 * it into a transparent picture.
 */
export function renderWithoutBackdrop(
  scene: THREE.Scene,
  alpha: AutoMovieRenderFilmAlpha | undefined,
  render: () => void,
): void {
  if (alpha !== "transparent") {
    render();
    return;
  }
  const backdrop: THREE.Scene["background"] = scene.background;
  scene.background = null;
  try {
    render();
  } finally {
    scene.background = backdrop;
  }
}
