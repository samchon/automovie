import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../statement/at";
import { beatsOf } from "./beatsOf";

test.each([8, 16])("only a demanded placement measures a stand across %i beats", (count) => {
  let reads = 0;
  const body = { id: "performer", names: { get leftSole() { ++reads; return "shoe"; } } };
  const who = { body, stood: at("standing") };
  const turns = Array.from({ length: count }, (_, i) => ({
    name: "bend" + i, arrives: 0.2, hips: null, bends: { "leftLowerLeg.flexion": i },
  }));
  const free = beatsOf(who, turns, "still", ["pack"]);
  for (const beat of free) {
    assert.equal(beat.root, null);
    assert.deepEqual(beat.named, []);
  }
  assert.equal(reads, 0, "no placement needs a leg length");
  const onFeet = turns.map((row) => ({ ...row, hips: {}, bears: { rightSole: 1 } }));
  const standing = beatsOf(who, onFeet, "still", ["pack"]);
  for (const beat of standing) {
    assert.deepEqual(beat.named[0]?.frame, { type: "mass", bodies: ["performer", "pack"] });
    assert.ok(beat.root);
  }
  assert.equal(reads, 1, "hips and chest share the same leg length");
  const cut = beatsOf({ ...who, body: "partner" }, onFeet.slice(0, 2));
  assert.equal(cut.length, 2);
  assert.deepEqual(cut[1]!.named[0]?.frame, { type: "mass", bodies: ["partner"] });
});
