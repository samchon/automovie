import assert from "node:assert/strict";
import { test } from "vitest";

import { relocateRecoveryPath } from "./relocateRecoveryPath";

test("addresses a finding in the input of the caller by its longest listed field", (): void => {
  const places: Readonly<Record<string, string>> = {
    $input: "$input.charts[2]",
    "$input.maxLeaves": "$input.maxPatches",
  };
  assert.equal(relocateRecoveryPath("$input.maxLeaves", places), "$input.maxPatches");
  assert.equal(relocateRecoveryPath("$input.pointsMm[3]", places), "$input.charts[2].pointsMm[3]");
  assert.equal(relocateRecoveryPath("$input[0]", places), "$input.charts[2][0]");
  // A longer name that starts with the same letters is another field.
  assert.equal(relocateRecoveryPath("$input.maxLeavesPerRound", places), "$input.charts[2].maxLeavesPerRound");
  assert.equal(relocateRecoveryPath("$input.owner", { "$input.maxLeaves": "$input.maxPatches" }), "$input.owner");
});
