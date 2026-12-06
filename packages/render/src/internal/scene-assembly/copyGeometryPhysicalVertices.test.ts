import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("refuses a negative source identity and accepts zero", (): void => {
    assert.doesNotThrow(() => copyGeometryPhysicalVertices({ sources: [{ domain: "edge", id: 0 }], vertices: [0] }));
    assert.throws(
      () => copyGeometryPhysicalVertices({ sources: [{ domain: "edge", id: -1 }], vertices: [0] }),
      /^Error: Physical sources need nonnegative IDs\.$/,
    );
  });
});
