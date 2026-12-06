import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { CORD_RADIAL_SEGMENTS } from "./CORD_RADIAL_SEGMENTS";
import { CORD_RING_SIZE } from "./CORD_RING_SIZE";
import { softPropCordTopology } from "./softPropCordTopology";

describe("softPropCordTopology", (): void => {
  test("emits seam UVs and two triangles per radial quad across adjacent rings", (): void => {
    const rings: number = 4;
    const topology = softPropCordTopology(rings);
    assert.equal(topology.ringCount, rings);
    assert.equal(topology.uvs.length, rings * CORD_RING_SIZE * 2);
    assert.equal(topology.indices.length, (rings - 1) * CORD_RADIAL_SEGMENTS * 6);
    // First ring has u = 0, last ring has u = 1, and radial seam closes v from 0 to 1.
    assert.equal(topology.uvs[0], 0);
    assert.equal(topology.uvs[1], 0);
    assert.equal(topology.uvs[(CORD_RING_SIZE - 1) * 2 + 1], 1);
    assert.equal(topology.uvs[(rings - 1) * CORD_RING_SIZE * 2], 1);
    // First quad connects ring 0 side 0 -> ring 1 side 0 -> ring 0 side 1.
    assert.deepEqual(topology.indices.slice(0, 6), [
      0, CORD_RING_SIZE, 1,
      CORD_RING_SIZE, CORD_RING_SIZE + 1, 1,
    ]);
  });
});
