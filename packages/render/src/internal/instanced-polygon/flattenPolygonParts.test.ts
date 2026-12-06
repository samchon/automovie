import * as THREE from "three";

import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildHumanPolygon } from "../polygon-body/buildHumanPolygon";
import { flattenPolygonParts } from "./flattenPolygonParts";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

describe("flattenPolygonParts", (): void => {
  test("merges emitted polygon modules in bind-local space with exact part ordinals and retires clones", (): void => {
    const drawing = buildHumanPolygon(fixture);
    try {
      const order: string[] = [...drawing.parts.keys()];
      const flattened = flattenPolygonParts(drawing.parts, order, "polygon-test");
      try {
        assert.equal(flattened.partCount, order.length);
        const partAttr = flattened.geometry.getAttribute("automoviePart");
        assert.ok(partAttr !== undefined);
        const expectedVertices: number = order.reduce(
          (sum: number, bone: string): number =>
            sum + drawing.parts.get(bone)!.geometry.getAttribute("position").count,
          0,
        );
        assert.equal(flattened.geometry.getAttribute("position").count, expectedVertices);
        assert.equal(partAttr.count, expectedVertices);
        assert.equal(partAttr.getX(0), 0);
        assert.equal(partAttr.getX(partAttr.count - 1), order.length - 1);
      } finally {
        flattened.geometry.dispose();
      }
    } finally {
      drawing.dispose();
    }
  });

  test("refuses an order matching no emitted parts", (): void => {
    const drawing = buildHumanPolygon(fixture);
    try {
      assert.throws(
        (): unknown => flattenPolygonParts(drawing.parts, ["nonexistentBone"], "empty"),
        /no polygon parts/u,
      );
    } finally {
      drawing.dispose();
    }
  });
});
