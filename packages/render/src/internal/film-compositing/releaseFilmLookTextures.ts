import type { IFilmResponseStage } from "./IFilmResponseStage";

/** Release the textures of the look the stage holds, if it holds one. */
export function releaseFilmLookTextures(stage: IFilmResponseStage): void {
  stage.look?.curves?.dispose();
  stage.look?.lattice?.dispose();
  stage.look = null;
}
