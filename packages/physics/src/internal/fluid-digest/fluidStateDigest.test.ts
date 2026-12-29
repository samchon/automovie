import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidState } from "@automovie/interface";

import { fluidStateDigest } from "./fluidStateDigest";

function state(partial: Partial<IAutoMovieFluidState> = {}): IAutoMovieFluidState {
  return {
    domain: "pond",
    step: 3,
    time: 0.3,
    depth: [0.5, 0.25],
    velocityX: [0, 1, -1],
    velocityZ: [0, 0, 0, 0],
    volume: 0.75,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
    ...partial,
  };
}

/** FNV-1a over the little-endian bytes of each double, written out per byte. */
function reference(values: number[]): string {
  let hash: number = 0x811c9dc5;
  for (const value of values) {
    const bytes: Uint8Array = new Uint8Array(new Float64Array([value]).buffer);
    // The platform's typed arrays are little-endian on every supported target.
    for (const byte of bytes) hash = Math.imul((hash ^ byte) >>> 0, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

test("hashes step, depths, face velocities and the four ledgers in order", () => {
  assert.equal(
    fluidStateDigest(state()),
    reference([3, 0.5, 0.25, 0, 1, -1, 0, 0, 0, 0, 0.75, 0, 0, 0]),
  );
});

test("pads the hash to eight lowercase hex digits including leading zeros", () => {
  const padded: string = fluidStateDigest(state({ step: 7 }));
  assert.equal(padded, "03b4f96c");
  assert.equal(padded.length, 8);
  assert.ok(padded.startsWith("0"));
  assert.match(padded, /^[0-9a-f]{8}$/);
});

test("omits domain and time and does not encode array boundaries", () => {
  assert.equal(
    fluidStateDigest(state({ domain: "lake", time: 99 })),
    fluidStateDigest(state()),
  );
  // Moving the last depth to the head of velocityX serializes the same bytes.
  assert.equal(
    fluidStateDigest(state({ depth: [0.5], velocityX: [0.25, 0, 1, -1] })),
    fluidStateDigest(state()),
  );
});

test("distinguishes signed zero", () => {
  assert.notEqual(
    fluidStateDigest(state({ outflowVolume: -0 })),
    fluidStateDigest(state()),
  );
});
