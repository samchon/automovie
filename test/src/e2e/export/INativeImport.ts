import type { IAutoMovieExportFile } from "@automovie/interface";

import type { IGodotScene } from "./IGodotScene";

/** One delivery in a folder other than the one it was written to, and the programs that read it. */
export interface INativeImport {
  /** Whether the delivery is one binary file or a document with its buffers. */
  readonly format: "glb" | "gltf";

  /** Every file of the delivery as it was written, the one to open first. */
  readonly files: readonly IAutoMovieExportFile[];

  /** Import one file of the folder, the first if omitted, and report it. */
  blender<T>(args?: readonly string[], file?: string): Promise<T>;

  /** Import one file of the folder, the first if omitted, and report it. */
  godot<T, O = never>(
    args?: readonly string[],
    file?: string,
  ): Promise<IGodotScene<T, O>>;

  /** Write other files in the place of those of the same name. */
  replace(files: readonly IAutoMovieExportFile[]): Promise<void>;
}
