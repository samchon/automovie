import * as THREE from "three";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";
import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRenderPolygonFigure } from "./createRenderPolygonFigure";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

function face(figure: AutoMovieRenderHumanPolygon.IFigure): THREE.Object3D | undefined {
  return figure.drawing.head.object.getObjectByName("human.cartoon.face");
}

describe("createRenderPolygonFigure", (): void => {
  test("builds the cartoon face once per head pose and expression, declaring its marks for collision", (): void => {
    const figure: AutoMovieRenderHumanPolygon.IFigure = createRenderPolygonFigure({ evaluate: (): ReturnType<typeof createHumanPolygonFixture> => fixture });
    try {
      figure.place({ posed: fixture.posed });
      const first: THREE.Object3D | undefined = face(figure);
      assert.ok(first !== undefined);
      assert.ok(readCollisionJointedBody(figure.object)?.parts.some((part: THREE.Object3D): boolean => part.name === "human.cartoon.nose"));
      figure.place({ posed: fixture.posed });
      assert.equal(face(figure), first);
      figure.place({ posed: fixture.posed }, undefined, { units: [{ unit: "tongueOut", intensity: 1, side: "both" }] });
      const second: THREE.Object3D | undefined = face(figure);
      assert.notEqual(second, first);
      assert.equal(first.parent, null);
      assert.deepEqual(figure.unsupported, ["tongueOut"]);
    } finally {
      figure.dispose();
    }
  });

  test("refuses placement after dispose", (): void => {
    const figure: AutoMovieRenderHumanPolygon.IFigure = createRenderPolygonFigure({ evaluate: (): ReturnType<typeof createHumanPolygonFixture> => fixture });
    figure.dispose();
    figure.dispose();
    assert.throws((): void => figure.place({ posed: fixture.posed }), /disposed/u);
  });
});
