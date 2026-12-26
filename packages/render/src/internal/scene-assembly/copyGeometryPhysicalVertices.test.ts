import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { copyGeometryPhysicalVertices } from "./copyGeometryPhysicalVertices";

type Physical = NonNullable<IAutoMovieMesh["physicalVertices"]>;

describe("copyGeometryPhysicalVertices", (): void => {
  test("copies rows and source identities so later edits of the input do not reach the copy", (): void => {
    const input: Physical = {
      sources: [
        { domain: "edge", id: 0 },
        { domain: "face", id: 4 },
      ],
      vertices: [0, null, 1, 1],
    };
    const copy: Physical = copyGeometryPhysicalVertices(input);
    assert.deepEqual(copy, {
      sources: [
        { domain: "edge", id: 0 },
        { domain: "face", id: 4 },
      ],
      vertices: [0, null, 1, 1],
    });
    assert.notEqual(copy.vertices, input.vertices);
    assert.notEqual(copy.sources, input.sources);
    assert.notEqual(copy.sources[1], input.sources[1]);
    input.vertices[0] = 1;
    input.sources[1]!.id = 9;
    assert.equal(copy.vertices[0], 0);
    assert.equal(copy.sources[1]!.id, 4);
  });

  test("keeps the length of a run of points", (): void => {
    const input: Physical = { sources: [{ domain: "skin", id: 3, count: 2 }], vertices: [0, 1] };
    assert.deepEqual(copyGeometryPhysicalVertices(input), input);
  });

  test("refuses a negative source identity and accepts zero", (): void => {
    assert.doesNotThrow(() => copyGeometryPhysicalVertices({ sources: [{ domain: "edge", id: 0 }], vertices: [0] }));
    assert.throws(
      () => copyGeometryPhysicalVertices({ sources: [{ domain: "edge", id: -1 }], vertices: [0] }),
      /^Error: Physical sources need nonnegative IDs\.$/,
    );
  });
});
