import type { IAutoMovieExportFile } from "@automovie/interface";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import type { IReaders } from "./IReaders";
import { openInBlender } from "./openInBlender";
import { openInGodot } from "./openInGodot";

/**
 * Write a delivery, move the whole folder away and let the readers import it
 * there, so a file that finds its parts by the first folder fails.
 */
export async function importNatively(
  { blender, godot }: IReaders,
  format: "glb" | "gltf",
  files: readonly IAutoMovieExportFile[],
  inspect: (imported: INativeImport) => Promise<void>,
): Promise<void> {
  let directory: string = await mkdtemp(
    path.join(tmpdir(), "automovie-recipient-"),
  );
  try {
    for (const { name, bytes } of files) {
      const target: string = path.join(directory, name);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, bytes, { flag: "wx" });
      console.log(
        name,
        bytes.length,
        createHash("sha256").update(bytes).digest("hex"),
      );
    }
    const moved: string = directory + "-moved";
    await rename(directory, moved);
    directory = moved;
    const main: string = files[0]!.name;
    await inspect({
      format,
      files,
      blender: <T>(args?: readonly string[], file: string = main): Promise<T> =>
        openInBlender(blender, path.join(moved, file), args),
      godot: <T, O>(
        args?: readonly string[],
        file: string = main,
      ): Promise<IGodotScene<T, O>> =>
        openInGodot(godot, path.join(moved, file), args),
      async replace(changed: readonly IAutoMovieExportFile[]): Promise<void> {
        for (const { name, bytes } of changed)
          await writeFile(path.join(moved, name), bytes);
      },
    });
  } finally {
    await rm(directory, { recursive: true });
  }
}
