import type { AutoMovieCompiler } from "@automovie/compiler";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { consumeMesh } from "./consumeMesh.ts";

/** Resolve modules before timing. Consume every retained vertex, triangle and normal after closing. */
export function buildHuman(read: IMotionWorkload.IRead, phase: (name: string) => void) {
  const { AutoMovieCompiler: Compiler } = read<typeof import("@automovie/compiler")>("@automovie/compiler");
  const { profileHumanConstruction } = read<{
    profileHumanConstruction(ctor: typeof AutoMovieCompiler, mark: typeof phase): Parameters<typeof consumeMesh>[0];
  }>("@automovie/human");
  return () => {
    const mesh = profileHumanConstruction(Compiler, phase);
    phase("consume");
    const result = consumeMesh(mesh);
    phase("complete");
    return result;
  };
}
