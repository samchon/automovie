import type { IAutoMovieLightPattern } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";
import { readLightPatternSpec } from "./readLightPatternSpec";
import { writeLightPatternSpec } from "./writeLightPatternSpec";

test("lends fixed draw samples without freezing or aliasing authored data", (): void => {
  const light: THREE.SpotLight = new THREE.SpotLight();
  const pixel = { r: 1, g: 0, b: 0, a: null, hex: null };
  const row: number[] = [1, 0];
  const input: IAutoMovieLightPattern = {
    distribution: { polar: [0, 180], azimuth: [0], shares: [row] },
    picture: { halfAngle: 45, columns: 1, colors: [pixel] },
  };
  writeLightPatternSpec(light, input, 1);
  const first: IAutoMovieLightPattern = readLightPatternSpec(light)!.pattern;
  pixel.r = 0.5;
  row[0] = 0.25;
  assert.equal(first.picture!.colors[0]!.r, 1);
  assert.equal(first.distribution!.shares[0]![0], 1);
  writeLightPatternSpec(light, input, 1);
  assert.deepEqual(readLightPatternSpec(light)!.pattern, input);
  for (const table of [
    first.picture!.colors, first.picture!.colors[0]!, first.distribution!.polar,
    first.distribution!.azimuth!, first.distribution!.shares, first.distribution!.shares[0]!,
  ]) assert.ok(Object.isFrozen(table));
});

test("a light keeps its record of a pattern until a number of it changes", (): void => {
  const light: THREE.SpotLight = new THREE.SpotLight();
  const color = { r: 1, g: 0, b: 0, a: null, hex: null };
  const pattern = (zero: number, share: number, red: number): IAutoMovieLightPattern => ({
    distribution: { polar: [zero, 180], azimuth: [0], shares: [[share, 0]] },
    picture: { halfAngle: 0.5, columns: 1, colors: [{ ...color, r: red }] },
  });
  const write = (declared: IAutoMovieLightPattern, reach: number): unknown => {
    writeLightPatternSpec(light, declared, reach);
    assert.deepEqual(readLightPatternSpec(light), { ...readLightPatternSpec(light)!, pattern: declared, reach, baseDecay: 2 });
    return light.userData[LIGHT_PATTERN_SPEC_KEY];
  };
  const first: unknown = write(pattern(0, 1, 1), 1);
  assert.equal(write(pattern(0, 1, 1), 1), first);
  let last: unknown = first;
  for (const [declared, reach] of [
    [pattern(0, 1, 1), 0.5],
    [pattern(-0, 1, 1), 0.5],
    [pattern(-0, 0.5, 1), 0.5],
    [pattern(-0, 0.5, 0.5), 0.5],
    [{ distribution: pattern(-0, 0.5, 1).distribution! }, 0.5],
  ] as const) {
    const next: unknown = write(declared, reach);
    assert.notEqual(next, last);
    assert.equal(write(declared, reach), next);
    last = next;
  }
  writeLightPatternSpec(light, {}, 0.5);
  assert.equal(readLightPatternSpec(light), undefined);
});
