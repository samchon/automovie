import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { markSites } from "./markSites.ts";

interface IMesh {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly normals: readonly number[];
}

/** Expose the fixture only to this in-memory bundle. Count actual blends and loft reuse only with stacks. */
export function constructionSources(profile: boolean) {
  return (file: string, source: string): string => {
    if (file === "packages/human/src/index.ts")
      return source + '\nexport { profileHumanConstruction } from "./executable/profileHumanConstruction";\n';
    if (!profile || file !== "packages/geometry/src/internal/loft-solid/composeLoftNodes.ts")
      return source;
    const code = markSites(source);
    const before = (site: string, statement: string): void => {
      code.replace(site, statement + " " + site, "Missing or ambiguous loft site " + site);
    };
    before("const solids:", "const counts = { union: 0, difference: 0, parts: 0, placements: 0 };");
    before("const cells:", "++counts[type];");
    before("return stands.map(", "++counts.parts; counts.placements += stands.length;");
    code.replace("return join(compose(tree)).tree;", `
      const result = join(compose(tree)).tree;
      console.log(JSON.stringify({ stage: "lofts", ...counts, built: solids.size }));
      return result;`, "Missing loft result");
    return code.finish();
  };
}

/** Resolve modules before timing. Consume every retained vertex, triangle and normal after closing. */
export function buildHuman(read: IMotionWorkload.IRead, phase: (name: string) => void) {
  const { AutoMovieCompiler: Compiler } = read<typeof import("@automovie/compiler")>("@automovie/compiler");
  const { profileHumanConstruction } = read<{
    profileHumanConstruction(ctor: typeof AutoMovieCompiler, mark: typeof phase): IMesh;
  }>("@automovie/human");
  return () => {
    const mesh = profileHumanConstruction(Compiler, phase);
    phase("consume");
    const result = consumeMesh(mesh);
    phase("complete");
    return result;
  };
}

/** Check the entire indexed surface and retain a compact identity independent of phase timing. */
export function consumeMesh({ positions, indices, normals }: IMesh) {
  const vertices = positions.length / 3;
  assert(vertices > 0 && Number.isInteger(vertices) && normals.length === positions.length);
  assert(indices.length > 0 && indices.length % 3 === 0);
  for (const values of [positions, normals])
    for (const value of values) assert(Number.isFinite(value), "Non-finite mesh component");
  for (const index of indices)
    assert(Number.isInteger(index) && index >= 0 && index < vertices, "Invalid mesh index");
  return {
    vertices, triangles: indices.length / 3, normals: normals.length / 3,
    digest: digest([positions, indices, normals].map((values) => digest(Float64Array.from(values)))),
  };
}
