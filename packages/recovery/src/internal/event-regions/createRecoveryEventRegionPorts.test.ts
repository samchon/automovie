import type { IAutoMovieRecoveryEventRegion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventRegionCells } from "./createRecoveryEventRegionCells";
import { createRecoveryEventRegionPorts } from "./createRecoveryEventRegionPorts";
import { createRecoveryEventRegionSource } from "./createRecoveryEventRegionSource";
import { createRecoveryEventRegionTopology } from "./createRecoveryEventRegionTopology";

describe("createRecoveryEventRegionPorts", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0),
  // consistently oriented, with heights measured along +y.
  const source: IAutoMovieRecoveryEventRegion.ISource = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  };
  function ports(query: IAutoMovieRecoveryEventRegion.IQuery): IAutoMovieRecoveryEventRegion.IResult {
    const prepared = createRecoveryEventRegionSource(source);
    const work = createRecoveryEventRegionCells(source, prepared, query);
    return createRecoveryEventRegionPorts(source, prepared, work, createRecoveryEventRegionTopology(source, prepared, work), query);
  }

  test("resolves a port on both faces of one component as unique", (): void => {
    const result = ports({
      beforeMm: 0,
      afterMm: 4,
      candidates: [0, 1],
      ports: [{ id: "rim", reference: { kind: "boundary", name: "rim" }, side: "before", faces: [0, 1] }],
    });
    assert.equal(result.ports.length, 1);
    assert.equal(result.ports[0].id, "rim");
    assert.deepEqual(result.ports[0].components, [result.components[0].id]);
  });

  test("refuses a duplicate port name, an unnamed boundary and an outside face", (): void => {
    const port: IAutoMovieRecoveryEventRegion.IQuery["ports"][number] = { id: "rim", reference: { kind: "boundary", name: "rim" }, side: "before", faces: [0] };
    const query = { beforeMm: 0, afterMm: 4, candidates: [0, 1] };
    assert.throws(() => ports({ ...query, ports: [port, port] }), /Distinct named ports/u);
    assert.throws(() => ports({ ...query, ports: [{ ...port, reference: { kind: "boundary", name: "" } }] }), /typed source-free reference/u);
    assert.throws(() => ports({ ...query, ports: [{ ...port, faces: [5] }] }), /original source face addresses/u);
  });
});
