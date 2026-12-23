import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { SUBSURFACE_SPREAD } from "./SUBSURFACE_SPREAD";
import { SUBSURFACE_TARGET } from "./SUBSURFACE_TARGET";
import { subsurfacePhysicalChunk } from "./subsurfacePhysicalChunk";

describe("subsurfacePhysicalChunk", (): void => {
  test("refuses a chunk that lost the direct diffuse line", (): void => {
    assert.throws((): string => subsurfacePhysicalChunk("void RE_Direct() {}"), /no longer has the direct diffuse line/u);
  });

  test("replaces only the first exact occurrence and keeps the rest of the chunk", (): void => {
    const patched: string = subsurfacePhysicalChunk(`a\n${SUBSURFACE_TARGET}\nb\n${SUBSURFACE_TARGET}\nc`);
    assert.equal(patched.split(SUBSURFACE_TARGET).length, 2);
    assert.match(patched, /\na\nreflectedLight\.directDiffuse \+= directLight\.color \* subsurfaceDiffuse\( dot\( geometryNormal, directLight\.direction \) \) \* diffuseBRDF \* \( 1\.0 - F \);\nb\n/u);
    assert.ok(patched.endsWith(`\nb\n${SUBSURFACE_TARGET}\nc`));
  });

  test("bounds each channel's spread on its own, so an edge finer than the spread stays neutral", (): void => {
    const patched: string = subsurfacePhysicalChunk(SUBSURFACE_TARGET);
    assert.ok(patched.includes("min( subsurfaceRadius * subsurfaceCurvature, vec3( SUBSURFACE_SPREAD ) ) / PI"));
    // Three deviations of the spread stay within one radius of the sphere.
    assert.ok(3 * SUBSURFACE_SPREAD <= 1);
  });

  test("addresses texel centres of the 64 by 32 table, (n - 1) t + 0.5 over n on each axis", (): void => {
    const patched: string = subsurfacePhysicalChunk(SUBSURFACE_TARGET);
    assert.ok(patched.includes("* 63.0 + 0.5 ) / 64.0"));
    assert.ok(patched.includes("* 31.0 + 0.5 ) / 32.0"));
    assert.match(patched, /^#define SUBSURFACE_SPREAD 0\.3+\nuniform vec3 subsurfaceRadius;\nuniform sampler2D subsurfaceTable;\nfloat subsurfaceCurvature;\n/u);
  });
});
