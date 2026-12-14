import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";

import { subjects } from "../../../../packages/archetypes/src/executable/subjects";

/**
 * Inspect each displayed stock rest and articulated pair on the capture clock:
 * turning a declared part of a rigid model splits it from its rest assembly,
 * so it is tested against the parts it moved relative to.
 */
export async function test_integration_archetypes_stock_pair_inspection(): Promise<void> {
  const scenes: ReturnType<typeof subjects> = subjects();
  for (const [name, variant] of [
    ["aircraft", "aircraft-turned"],
    ["bird", "bird-raised"],
    ["fish", "fish-curled"],
    ["flower", "flower-bent"],
    ["grass", "grass-bent"],
    ["helicopter", "helicopter-turned"],
    ["insect", "insect-folded"],
    ["shrub", "shrub-bent"],
    ["snake", "snake-bent"],
  ] as const) {
    const draw: IAutoMovieRenderDrawScene = await scenes[name]!.create();
    try {
      await draw.seek(0);
      const tick: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 0, outputFrame: 0 };
      const packet: IAutoMovieInspectionDiagnostics | undefined = draw.inspectPlaced?.({
        time: tick,
        scene: draw.scene,
        camera: draw.camera,
        width: draw.width,
        height: draw.height,
        mode: "capture",
      });
      assert.ok(packet !== undefined, name);
      assert.deepEqual(packet.time, tick, name);
      assert.ok(packet.coverage.some(
        (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
          row.check === "collision" && row.success && row.required,
      ), name);
      const groups: string[] = packet.coverage.flatMap(
        (row: IAutoMovieInspectionDiagnostics.ICoverage): string[] =>
          row.success || row.type !== "excluded" || row.reason !== "rigid-assembly"
            ? []
            : [row.key],
      );
      assert.ok(groups.some((key: string): boolean => key.endsWith(`"${name}"]`)), name);
      assert.ok(
        groups.some((key: string): boolean => key.includes(`"${variant}#`)),
        `${name}: articulated parts must undergo collision checks against their rest groups`,
      );
    } finally {
      draw.dispose?.();
    }
  }
}
