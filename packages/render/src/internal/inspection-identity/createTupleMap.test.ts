import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITupleMap } from "./ITupleMap";
import { createTupleMap } from "./createTupleMap";

describe("createTupleMap", (): void => {
  test("tells apart keys that differ in a part, its type, their split or their length", (): void => {
    const keys: ITupleMap.Key[] = [
      ["a", "b"],
      ["ab"],
      ["a"],
      ["a", "b", "c"],
      ["a", 1],
      ["a", "1"],
      ["a", null],
      ["a", "null"],
      [],
    ];
    const map: ITupleMap<number> = createTupleMap();
    for (const [index, key] of keys.entries()) {
      assert.equal(map.get(key), undefined);
      map.set(key, index);
    }
    for (const [index, key] of keys.entries()) assert.equal(map.get([...key]), index);
  });

  test("keeps the first order when an equal key gets another value", (): void => {
    const map: ITupleMap<string> = createTupleMap();
    map.set(["x", 1], "first");
    map.set(["y", 1], "second");
    map.set(["x", 1], "third");
    assert.deepEqual(map.values(), ["third", "second"]);
    assert.equal(map.get(["x"]), undefined);
  });
});
