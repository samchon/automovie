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
  const { profileHumanConstruction } = read<{
    profileHumanConstruction(
      ctor: typeof AutoMovieCompiler, mark: typeof phase, added: number,
    ): Parameters<typeof consumeMesh>[0];
  }>("@automovie/human");
  let calls: number = 0;
  return () => {
    const mesh = profileHumanConstruction(Compiler, phase, calls++);
    phase("consume");
    const result = consumeMesh(mesh);
    phase("complete");
    return result;
  };
}
