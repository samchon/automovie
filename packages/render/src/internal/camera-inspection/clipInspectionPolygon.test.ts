import { Plane, Vector3 } from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipInspectionPolygon } from "./clipInspectionPolygon";

test("closes the clipped polygon in order without altering the input vertices", () => {
  const polygon = [
    new Vector3(-1, -1, 0),
    new Vector3(1, -1, 0),
    new Vector3(1, 1, 0),
    new Vector3(-1, 1, 0),
  ];
  const original = polygon.map((vertex) => vertex.toArray());
  const output = Array.from({ length: 5 }, () => new Vector3(9, 9, 9));
  const plane = new Plane(new Vector3(1, 0, 0), 0);

  const count = clipInspectionPolygon(polygon, polygon.length, plane, output);

  assert.equal(count, 4);
  assert.deepEqual(output.map((vertex) => vertex.toArray()), [
    [0, -1, 0],
    [1, -1, 0],
    [1, 1, 0],
    [0, 1, 0],
    [9, 9, 9],
  ]);
  assert.deepEqual(polygon.map((vertex) => vertex.toArray()), original);
});

test("keeps vertices on the plane and produces an empty outside polygon", () => {
  const polygon = [new Vector3(0, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
  const output = Array.from({ length: 4 }, () => new Vector3());
  const normal = new Vector3(1, 0, 0);

  assert.equal(clipInspectionPolygon(polygon, 3, new Plane(normal, 0), output), 3);
  assert.deepEqual(output.slice(0, 3).map((vertex) => vertex.toArray()), [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  assert.equal(clipInspectionPolygon(polygon, 3, new Plane(normal, -1), output), 0);
});
