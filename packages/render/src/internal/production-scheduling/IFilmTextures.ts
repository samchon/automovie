import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

/** Admission results and project graphics owned by one film mount. */
export interface IFilmTextures {
  readonly diagnostics: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
  loadImage(shot: string, asset: string): Promise<THREE.Texture>;
  dispose(): void;
}
