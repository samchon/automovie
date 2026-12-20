import { AutoMovieFilmContactFoleyOperations } from "@automovie/film";
import { AutoMovieGeometrySpace } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieFootfall,
  IAutoMovieModel,
  IAutoMovieSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { productionSoundCompiled } from "../test/sound/productionSoundCompiled";

const prepareDeriveProductionSoundFootfall = AutoMovieFilmContactFoleyOperations.prepareDeriveProductionSoundFootfall;

function v(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

const actor: IAutoMovieModel = {
  id: "actor-model",
  name: null,
  origin: "generated",
  parts: [],
  skeleton: null,
  body: null,
  materials: [],
  footwear: "plastic",
  asset: null,
};

// A stone floor with a raised wooden stage over its corner (2..4, 2..4).
const space: IAutoMovieSpace = {
  id: "set",
  surfaces: [
    { id: "floor", kind: "floor", polygon: [v(0, 0), v(10, 0), v(10, 10), v(0, 10)], anchor: v(0, 0), rampTo: null, acoustic: "stone" },
    { id: "stage", kind: "platform", polygon: [v(2, 2), v(4, 2), v(4, 4), v(2, 4)], anchor: { x: 2, y: 1, z: 2 }, rampTo: null, acoustic: "wood" },
  ],
  walkable: ["floor", "stage"],
};

function step(node: string, x: number, z: number): IAutoMovieFootfall {
  return { id: `${node}-${x}-${z}`, node, foot: "leftFoot", time: 0.5, point: v(x, z), velocity: { x: 0, y: -3, z: 4 } };
}

describe("prepareDeriveProductionSoundFootfall", (): void => {
  const compiled: IAutoMovieCompiledShotSource = { ...productionSoundCompiled(), models: [actor] };

  test("strikes the declared footwear on the topmost surface's acoustic class at the touchdown speed", (): void => {
    const contact = prepareDeriveProductionSoundFootfall(compiled, AutoMovieGeometrySpace.prepareSpace(space));
    const sizeMeters: number = 0.3;
    for (const [x, z, surface, material] of [
      [3, 3, "stage", "wood"],
      [8, 8, "floor", "stone"],
      [20, 20, "ground", "soft"],
    ] as const) {
      // |(0, -3, 4)| = 5 m/s.
      assert.deepEqual(contact(step("actor", x, z)), {
        participants: [
          { subject: "actor", material: "plastic", sizeMeters },
          { subject: surface, material, sizeMeters },
        ],
        impactSpeed: 5,
      }, `${x}, ${z}`);
    }
  });

  test("sounds an undeclared foot and a scene without a space as soft", (): void => {
    const contact = prepareDeriveProductionSoundFootfall(compiled, null);
    assert.deepEqual(contact(step("stranger", 3, 3)).participants, [
      { subject: "stranger", material: "soft", sizeMeters: 0.3 },
      { subject: "ground", material: "soft", sizeMeters: 0.3 },
    ]);
  });
});
