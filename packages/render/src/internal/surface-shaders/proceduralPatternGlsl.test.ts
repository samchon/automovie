import type { IAutoMovieProceduralSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { proceduralPatternGlsl } from "./proceduralPatternGlsl";

const kinds: IAutoMovieProceduralSurface["kind"][] = ["wood", "stone", "plaster", "clay", "fabric", "brushedMetal"];

describe("proceduralPatternGlsl", (): void => {
  test("declares the shared uniforms and one pattern function for every kind", (): void => {
    for (const kind of kinds) {
      const glsl: string = proceduralPatternGlsl(kind);
      assert.ok(glsl.startsWith("uniform uint uProceduralSeed;\nuniform float uProceduralScale;\n"), kind);
      assert.equal(glsl.split("float autoMovieProceduralPattern( vec3 p ) {").length, 2, kind);
      assert.ok(glsl.endsWith("\n}"), kind);
    }
  });

  test("compiles only the material's own kind", (): void => {
    assert.ok(proceduralPatternGlsl("wood").includes("cos( 6.283185307179586 * radius / s )"));
    assert.equal(proceduralPatternGlsl("stone").includes("radius"), false);
    assert.ok(proceduralPatternGlsl("stone").includes("autoMovieProceduralCells"));
    assert.ok(proceduralPatternGlsl("fabric").includes("warpSign"));
    // Plaster and clay share one fractal body.
    assert.equal(proceduralPatternGlsl("plaster"), proceduralPatternGlsl("clay"));
  });
});
