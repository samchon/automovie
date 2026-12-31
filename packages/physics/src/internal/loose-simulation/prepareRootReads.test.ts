import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import { prepareRootReads } from "./prepareRootReads";

describe("the roots of the bodies that carry loose parts", (): void => {
  test("are each read once, however many parts hang on a body", (): void => {
    const constant = (kind: "place" | "attitude", values: readonly number[]) => ({
      kind,
      width: values.length,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    let reads = 0;
    const bodies = [0, 1].map((number) => ({
      get body(): number {
        ++reads;
        return number;
      },
      pieces: null,
    }));
    const led = [0, 1].map((body) => ({
      body,
      link: 0,
      move: { place: constant("place", [body, 2, 3]), attitude: constant("attitude", [0, 0, 0, 1]) },
    }));
    const rootOf = prepareRootReads(
      { props: { bodies, led }, groups: [] } as unknown as ILooseCase,
      new Float64Array(0),
      4,
      "right",
    );
    const asked = [0, 1, 0, 0, 1].map((index) => rootOf(index)!);
    assert.equal(reads, 2);
    assert.equal(asked[0], asked[2]);
    assert.equal(asked[0], asked[3]);
    assert.equal(asked[1], asked[4]);
    assert.deepEqual([...asked[0]!.subarray(0, 3)], [0, 2, 3]);
    assert.deepEqual([...asked[1]!.subarray(0, 3)], [1, 2, 3]);
  });
});
