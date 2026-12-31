import type { AutoMovieCompiler } from "@automovie/compiler";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { consumeMesh } from "./consumeMesh.ts";

/**
 * Resolve modules before timing. Consume every retained vertex, triangle and normal after closing.
 *
 * Each call constructs the whole person again. A later one adds as many
 * millimetres to the waist as calls came before it.
 */
export function buildHuman(read: IMotionWorkload.IRead, phase: (name: string) => void) {
  const { AutoMovieCompiler: Compiler } = read<typeof import("@automovie/compiler")>("@automovie/compiler");
  const { profileHumanConstruction, inspectHumanStageMesh } = read<{
    profileHumanConstruction(
      ctor: typeof AutoMovieCompiler, mark: typeof phase, added: number,
    ): Parameters<typeof consumeMesh>[0];
    inspectHumanStageMesh(stage: "sealedTrimmed", mesh: Parameters<typeof consumeMesh>[0], spec: {
      expectedComponents: number;
      expectedEuler: number;
      boundaries: { name: string; side: "right" | "midline"; closed: boolean }[];
    }): {
      vertices: number;
      triangles: number;
      components: number;
      eulerCharacteristic: number;
      closedSphereLike: boolean;
      selfIntersections: number;
      findings: readonly { kind: string; detail: string }[];
    };
  }>("@automovie/human");
  let calls: number = 0;
  return () => {
    const mesh = profileHumanConstruction(Compiler, phase, calls++);
    phase("consume");
    const result = consumeMesh(mesh);
    // Inspect the sealed triangles outside the build clock. Contacting lip
    // margins have separate physical rows even at coincident positions.
    phase("inspect");
    const inspection = inspectHumanStageMesh("sealedTrimmed", mesh, {
      expectedComponents: 1, expectedEuler: 2,
      boundaries: Object.keys(mesh.boundaries ?? {}).map((name) => ({
        name, side: name.endsWith(".right") ? "right" : "midline",
        closed: !mesh.openBoundaries?.has(name),
      })),
    });
    phase("complete");
    return { ...result, inspection };
  };
}
