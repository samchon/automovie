import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderHumanPolygon } from "../../scene/AutoMovieRenderHumanPolygon";
import { createHumanPolygonFixture } from "../test/human/createHumanPolygonFixture";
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

  test("skips cartoon face rebuilds on unchanged or equal-value inputs and detects in-place mutations", (): void => {
    const figure: AutoMovieRenderHumanPolygon.IFigure = createRenderPolygonFigure({ evaluate: (): ReturnType<typeof createHumanPolygonFixture> => fixture });
    let frontQueries: number = 0;
    const originalFrontAt: (y: number, z: number) => number | undefined = figure.drawing.head.frontAt;
    figure.drawing.head.frontAt = (y: number, z: number): number | undefined => {
      ++frontQueries;
      return originalFrontAt(y, z);
    };
    try {
      const gaze: NonNullable<Parameters<AutoMovieRenderHumanPolygon.IFigure["place"]>[1]> = {
        eyes: { left: { horizontal: 6, vertical: -2 }, right: { horizontal: 6, vertical: -2 } },
        jaw: { opening: 4, protrusion: 1, lateralExcursion: 0 },
      };
      const expression: NonNullable<Parameters<AutoMovieRenderHumanPolygon.IFigure["place"]>[2]> = {
        units: [{ unit: "lipCornerPuller", side: "both", intensity: 0.6 }],
        mouth: { lips: { lipTightener: { left: 0.2, right: 0.3 } } },
      };

      // Initial build queries head front once.
      figure.place({ posed: fixture.posed }, gaze, expression);
      const builtFace: THREE.Object3D | undefined = face(figure);
      const initialQueries: number = frontQueries;
      assert.ok(builtFace !== undefined && initialQueries > 0);

      // Same references and freshly allocated equal-value objects must reuse the mounted face with zero front queries.
      figure.place({ posed: fixture.posed }, gaze, expression);
      figure.place(
        { posed: fixture.posed },
        {
          eyes: { left: { horizontal: 6, vertical: -2 }, right: { horizontal: 6, vertical: -2 } },
          jaw: { opening: 4, protrusion: 1, lateralExcursion: 0 },
        },
        {
          units: [{ unit: "lipCornerPuller", side: "both", intensity: 0.6 }],
          mouth: { lips: { lipTightener: { left: 0.2, right: 0.3 } } },
        },
      );
      assert.equal(face(figure), builtFace);
      assert.equal(frontQueries, initialQueries);

      // In-place mutation of the caller's object must expose the changed dependency and rebuild.
      expression.units[0]!.intensity = 0.85;
      figure.place({ posed: fixture.posed }, gaze, expression);
      const rebuiltFace: THREE.Object3D | undefined = face(figure);
      assert.notEqual(rebuiltFace, builtFace);
      assert.ok(frontQueries > initialQueries);

      // Neutral repeated calls stay at zero rebuilds after switching back to neutral.
      figure.place({ posed: fixture.posed });
      const neutralFace: THREE.Object3D | undefined = face(figure);
      const afterNeutralQueries: number = frontQueries;
      figure.place({ posed: fixture.posed });
      figure.place({ posed: fixture.posed }, undefined, undefined);
      assert.equal(face(figure), neutralFace);
      assert.equal(frontQueries, afterNeutralQueries);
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
