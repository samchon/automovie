import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEffectParticleBlock } from "./IEffectParticleBlock";
import { effectParticleBlock } from "./effectParticleBlock";

test("a sparse seek allocates only the occupied runs of 64 slots", (): void => {
  const blocks: Map<number, IEffectParticleBlock> = new Map();
  const last = effectParticleBlock(blocks, 65_535)!;
  assert.equal(effectParticleBlock(blocks, 65_472), last);
  assert.equal(effectParticleBlock(blocks, 65_536), undefined);
  assert.deepEqual([...blocks.keys()], [65_472]);
  const first = effectParticleBlock(blocks, 0)!;
  assert.notEqual(first, last);
  assert.equal(blocks.size, 2);
  for (const block of blocks.values()) {
    let bytes: number = 0;
    for (const column of Object.values(block))
      if (ArrayBuffer.isView(column)) bytes += column.byteLength;
    assert.equal(bytes, 64 * 73);
  }
});
