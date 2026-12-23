import assert from "node:assert/strict";
import { test } from "vitest";

import { listUndrawnInspectorParts } from "./listUndrawnInspectorParts";
import { readInspectorAddress } from "./readInspectorAddress";

test("names each list of a request that only its capture draws", (): void => {
  for (const [address, parts] of [
    ["", []],
    ["from=0&to=2&rate=4&views=front;left", []],
    ["at=1", []],
    ["at=1,2,3", ["3 seconds"]],
    ["events=1", ["the frames around 1 event"]],
    [
      "sweep=horse/*&compare=before",
      ["each unit of horse/* alone", "a comparison with round before"],
    ],
    ["stages=color", ["the stages of the build-up"]],
  ] as const)
    assert.deepEqual(
      listUndrawnInspectorParts(readInspectorAddress(address)),
      parts,
      address,
    );
});
