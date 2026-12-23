import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import { disturbsPlacedSteps } from "./disturbsPlacedSteps";
import { readPlacedSteps } from "./readPlacedSteps";

describe("readPlacedSteps", (): void => {
  const gap: IAutoMovieRenderDrawScene.IPlacedStep = {
    id: "gap",
    phase: "observe",
    disturbedBy: AutoMovieRenderInspectionEffect.GEOMETRY,
    run: (): undefined => undefined,
  };

  test("lists the observation, the subject's own steps and the drawing work in order", (): void => {
    assert.deepEqual(readPlacedSteps({}), []);
    assert.deepEqual(
      readPlacedSteps({
        inspectPlaced: ({ time }) => ({
          scope: "s",
          time,
          findings: [],
          coverage: [],
        }),
        placedSteps: [gap],
        beforeDraw: (): void => {},
      }).map(({ id, phase }): string => `${phase} ${id}`),
      ["observe inspectPlaced", "observe gap", "prepare beforeDraw"],
    );
  });

  test("refuses two steps of one id", (): void => {
    assert.throws(
      (): unknown => readPlacedSteps({ placedSteps: [gap, gap] }),
      /Two placed steps have the id "gap"/u,
    );
    assert.throws(
      (): unknown =>
        readPlacedSteps({
          placedSteps: [{ ...gap, id: "beforeDraw" }],
          beforeDraw: (): void => {},
        }),
      /"beforeDraw"/u,
    );
  });

  test("is disturbed only by an effect that one of its steps names", (): void => {
    const { GEOMETRY, MATERIAL, SCREEN, VISIBILITY } =
      AutoMovieRenderInspectionEffect;
    const everything: number =
      AutoMovieRenderInspectionEffect.APPEARANCE | SCREEN;
    assert.equal(disturbsPlacedSteps({}, everything), false);
    assert.equal(disturbsPlacedSteps({ placedSteps: [gap] }, VISIBILITY), false);
    assert.equal(
      disturbsPlacedSteps({ placedSteps: [gap] }, VISIBILITY | GEOMETRY),
      true,
    );
    const mirror: Pick<IAutoMovieRenderDrawScene, "beforeDraw"> = {
      beforeDraw: (): void => {},
    };
    assert.equal(disturbsPlacedSteps(mirror, MATERIAL), true);
    assert.equal(disturbsPlacedSteps(mirror, SCREEN), false);
  });
});
