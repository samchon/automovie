import assert from "node:assert/strict";

import type { IExportOptics } from "./IExportOptics";
import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { damageExportFiles } from "./damageExportFiles";
import { validateGltf } from "./validateGltf";
import { verifyExportOptics } from "./verifyExportOptics";

/**
 * Seek both importers through KHR_animation_pointer camera and light
 * streams at their keys and interior instants, then trade two valid light
 * intensity addresses that the format validator cannot tell apart.
 */
export async function inspectNativeOptics(
  { format, files, blender, godot, replace }: INativeImport,
): Promise<void> {
  // Both keys and two interior instants, where a recipient that
  // interpolates a converted property instead of the pointer value drifts.
  const seconds: number[] = [0, 0.25, 0.5, 1];
  const args: string[] = ["optics", ...seconds.map(String)];
  const author: { optics: IExportOptics[] } = await blender(args);
  const runtime: IGodotScene<never, IExportOptics> = await godot(args);
  const losses: Record<string, number | null> = {
    ...verifyExportOptics("Blender", author.optics, seconds),
    ...verifyExportOptics("Godot", runtime.optics, seconds),
  };
  console.log({ format, losses });
  const traded = damageExportFiles(files, "pointer");
  await validateGltf(traded);
  await replace(traded);
  const damaged: IGodotScene<never, IExportOptics> = await godot(args);
  assert.throws(
    (): void => {
      verifyExportOptics("Godot", damaged.optics, seconds);
    },
    /Godot sun at 0 s/u,
  );
}
