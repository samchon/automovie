import type { IAutoMovieExportFile } from "@automovie/interface";

import type { IGodotScene } from "./openInGodot";

/** One delivery in a folder other than the one it was written to, and the programs that read it. */
export interface INativeImport {
  readonly format: "glb" | "gltf";
  readonly files: readonly IAutoMovieExportFile[];

  /** Import one file of the folder, the first if omitted, and report it. */
  blender<T>(args?: readonly string[], file?: string): Promise<T>;

  /** Import one file of the folder, the first if omitted, and report it. */
  godot<T, O = never>(args?: readonly string[], file?: string): Promise<IGodotScene<T, O>>;

  /** Write other files in the place of those of the same name. */
  replace(files: readonly IAutoMovieExportFile[]): Promise<void>;
}
