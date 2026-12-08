import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

/** The renderer tone mapping that draws one scene tone curve. */
export function rendererToneMapping(
  curve: IAutoMovieSceneEnvironment["toneMapping"],
): THREE.ToneMapping {
  switch (curve) {
    case "none":
      return THREE.NoToneMapping;
    case "acesFilmic":
      return THREE.ACESFilmicToneMapping;
    case "agx":
      return THREE.AgXToneMapping;
    case "neutral":
      return THREE.NeutralToneMapping;
  }
}
