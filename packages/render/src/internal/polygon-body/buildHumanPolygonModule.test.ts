import { Box3, BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPolygonFront } from "./readHumanPolygonFront";

describe("polygon module front lookup", () => {
  test("selects the front double-sided hit independently of triangle order", () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(
        [1, 0, 0, 1, 1, 0, 1, 0, 1, 3, 0, 0, 3, 1, 0, 3, 0, 1],
        3,
      ),
    );
    const bounds = new Box3(new Vector3(1, 0, 0), new Vector3(3, 1, 1));

    geometry.setIndex([0, 1, 2, 5, 4, 3]);
    assert.equal(readHumanPolygonFront(geometry, bounds, 0.25, 0.25), 3);
    geometry.setIndex([5, 4, 3, 0, 1, 2]);
    assert.equal(readHumanPolygonFront(geometry, bounds, 0.25, 0.25), 3);
    assert.equal(readHumanPolygonFront(geometry, bounds, 0.75, 0.75), undefined);
  });
});
