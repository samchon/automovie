import type {
  IAutoMovieFilmLook,
  IAutoMovieFilmOptics,
} from "@automovie/interface";
import * as THREE from "three";

import type { IFilmResponseStage } from "./IFilmResponseStage";
import { createFilmLookTextures } from "./createFilmLookTextures";
import { releaseFilmLookTextures } from "./releaseFilmLookTextures";

/**
 * Give the final pass the look of a second. The textures stay while the same
 * look is drawn, and a second without one keeps them, so a cut back to the look
 * sends nothing again.
 */
export function prepareFilmLook(
  stage: IFilmResponseStage,
  look: IAutoMovieFilmLook | undefined,
): void {
  const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
  uniforms.uLook!.value =
    look === undefined ? 0 : look.input === "picture" ? 1 : 2;
  if (look === undefined) return;
  if (stage.look?.look !== look) {
    releaseFilmLookTextures(stage);
    stage.look = createFilmLookTextures(look);
  }
  if (look.input !== "picture")
    uniforms.uLookStops!.value =
      new THREE.Vector2(look.input.minimum, look.input.maximum);
  const range = (
    channels: IAutoMovieFilmOptics.IChannels | undefined,
    absent: number,
  ): THREE.Vector3 =>
    channels === undefined
      ? new THREE.Vector3(absent, absent, absent)
      : new THREE.Vector3(channels.r, channels.g, channels.b);
  uniforms.tCurves!.value = stage.look!.curves;
  uniforms.uCurves!.value = look.curves?.size ?? 0;
  uniforms.uCurvesMinimum!.value = range(look.curves?.minimum, 0);
  uniforms.uCurvesMaximum!.value = range(look.curves?.maximum, 1);
  uniforms.tLattice!.value = stage.look!.lattice;
  uniforms.uLattice!.value = look.lattice?.size ?? 0;
  uniforms.uLatticeMinimum!.value = range(look.lattice?.minimum, 0);
  uniforms.uLatticeMaximum!.value = range(look.lattice?.maximum, 1);
}
