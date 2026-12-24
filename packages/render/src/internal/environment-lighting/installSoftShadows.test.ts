import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { installSoftShadows } from "./installSoftShadows";

/** The text a program of one shadow filter keeps of a chunk. */
function keep(chunk: string, filter: string): string {
  // Whether each open block keeps its lines, and whether a branch of it was taken.
  const open: { on: boolean; taken: boolean }[] = [];
  return chunk
    .split("\n")
    .map((line: string): string => line.trim())
    .filter((word: string): boolean => {
      if (/^#if/u.test(word)) {
        const on: boolean = !/SHADOWMAP_TYPE/u.test(word) || word.includes("!") !== word.includes(filter);
        open.push({ on, taken: on });
        return false;
      }
      const block: { on: boolean; taken: boolean } | undefined = open.at(-1);
      if (/^#el/u.test(word) && block !== undefined) {
        block.on = !block.taken && (!word.includes("SHADOWMAP_TYPE") || word.includes(filter));
        block.taken ||= block.on;
        return false;
      }
      if (word.startsWith("#endif")) {
        open.pop();
        return false;
      }
      return word !== "" && open.every(({ on }): boolean => on);
    })
    .join("\n");
}

test("a plain map is read once by one function for each shape, and the comparing reads stay", (): void => {
  const before: string = keep(THREE.ShaderChunk.shadowmap_pars_fragment, "PCF");
  installSoftShadows();
  installSoftShadows();
  const chunk: string = THREE.ShaderChunk.shadowmap_pars_fragment;
  assert.equal(chunk.split("void softView(").length, 2);
  assert.equal(keep(chunk, "PCF"), before);
  const plain: string = keep(chunk, "BASIC");
  for (const name of ["getShadow", "getPointShadow", "getSunShadow", "interleavedGradientNoise", "vogelDiskSample"])
    assert.equal(plain.match(new RegExp(`(?:float|vec2) ${name}\\(`, "gu"))?.length, 1, name);
});

test("each kind of light tells the read its view before its map is read", (): void => {
  installSoftShadows();
  for (const chunk of [THREE.ShaderChunk.lights_fragment_begin, THREE.ShaderChunk.shadowmask_pars_fragment])
    for (const [view, map] of [
      ["softSunX =", "getSunShadow( sunShadowMap"],
      ["softFlat( directionalShadowMatrix[ i ]", "getShadow( directionalShadowMap"],
      ["softFlat( spotLightMatrix[ i ]", "getShadow( spotShadowMap"],
      ["softNormal =", "getPointShadow( pointShadowMap"],
    ] as const) {
      const at: number = chunk.indexOf(view);
      assert.ok(at !== -1 && at < chunk.indexOf(map), map);
    }
});
