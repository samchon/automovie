import type { IAutoMovieColor } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";

/** Draw a gap without borrowing the previous shot's optics or clear state. */
export function clearFiller(
  renderer: AutoMovieRenderDrawFilm.IRenderer,
  filler: Readonly<IAutoMovieColor>,
  plate: boolean = false,
): void {
  if (
    !renderer.getClearColor ||
    !renderer.setClearColor ||
    !renderer.getClearAlpha
  )
    throw new Error("A film gap needs a renderer with clear colour control.");
  const color: THREE.Color = renderer.getClearColor(new THREE.Color());
  const alpha: number = renderer.getClearAlpha();
  renderer.setRenderTarget(null);
  try {
    renderer.setClearColor(
      plate
        ? new THREE.Color(0, 0, 0)
        : new THREE.Color(filler.r, filler.g, filler.b),
      plate ? 0 : (filler.a ?? 1),
    );
    renderer.clear();
  } finally {
    renderer.setClearColor(color, alpha);
  }
}
