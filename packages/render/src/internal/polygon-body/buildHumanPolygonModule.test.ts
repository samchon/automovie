import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { Box3, BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

import { prepareHumanPolygonFront } from "./prepareHumanPolygonFront";

describe("polygon module front lookup", () => {
  test("selects the front double-sided hit independently of triangle order", () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(
        [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 3, 1, 0, 3, 0, 1, 3],
        3,
      ),
    );
    const bounds = new Box3(new Vector3(0, 0, 1), new Vector3(1, 1, 3));

    geometry.setIndex([0, 1, 2, 5, 4, 3]);
    assert.equal(prepareHumanPolygonFront(geometry, bounds)(0.25, 0.25), 3);
    geometry.setIndex([5, 4, 3, 0, 1, 2]);
    assert.equal(prepareHumanPolygonFront(geometry, bounds)(0.25, 0.25), 3);
    assert.equal(prepareHumanPolygonFront(geometry, bounds)(0.75, 0.75), undefined);
  });
});
