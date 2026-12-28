import { AutoMovieArchetypeHurdle, AutoMovieArchetypePart } from "@automovie/archetypes";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { type ISceneRecipe, mark, place, stand } from "../catalog/stage";
import { drawMotion } from "./drawMotion";
import { prepareMotion } from "./prepareMotion";

const STANDING: ISceneRecipe = {
  actors: [{ id: "performer", x: 0.5, z: -1, facing: 90 }],
  statements: [stand("performer")],
  end: mark("start", 0.1),
  camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
};

test("a person stands on the stage as the polygon model of their own body", (): void => {
  const { value } = prepareMotion("standing", STANDING);
  assert.ok(value !== null);
  const drawing = value.drawings.get("performer");
  assert.ok(drawing !== undefined && drawing.model.parts.length > 0);
  // The floor has no model of its own, so its solids are drawn.
  assert.equal(value.drawings.has("floor"), false);

  const drawn = drawMotion(value);
  try {
    assert.equal(drawn.duration, 0.1);
    const performer = drawn.scene.getObjectByName("performer");
    assert.ok(performer !== undefined && drawn.scene.getObjectByName("floor") !== undefined);
    drawn.scene.updateMatrixWorld(true);
    const { min, max } = new THREE.Box3().setFromObject(performer, true);
    // Declared 1.7558 m tall. The scalp has no hair, and the soles rest on the floor.
    assert.ok(Math.abs(min.y) < 0.01, `soles at ${min.y} m`);
    assert.ok(Math.abs(max.y - 1.7558) < 0.02, `top at ${max.y} m`);
    // The body stands where the recipe puts it and faces +X, so its width runs along Z.
    assert.ok(min.x < 0.5 && max.x > 0.5 && min.z < -1 && max.z > -1);
    assert.ok(max.z - min.z > max.x - min.x);
  } finally {
    drawn.dispose();
  }
});

test("a part-model prop compiles and draws beside the performer", (): void => {
  const recipe: ISceneRecipe = {
    actors: [{ id: "performer", x: 0, z: -0.6, facing: 0 }],
    props: [{
      model: AutoMovieArchetypePart.model(
        "bar",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeHurdle.part({
            height: 0.2,
            width: 1.15,
            railHeight: 0.06,
            barHeight: 0.04,
            barKg: 0.3,
            massKg: 10,
            footLength: 0.6,
            postThickness: 0.03,
            barDepth: 0.02,
          }),
        ),
      ),
      fixed: true,
      start: place(0, 0, 0),
    }],
    statements: [stand("performer")],
    end: mark("start", 0.1),
    camera: { eye: { x: 2, y: 1, z: 2 }, target: { x: 0, y: 0.5, z: 0 } },
  };
  const { value, errors } = prepareMotion("hurdle-prop", recipe);
  assert.equal(errors, 0);
  assert.ok(value !== null);
  const drawing = value.drawings.get("bar");
  assert.ok(drawing !== undefined && drawing.model.parts.length > 0);
  const drawn = drawMotion(value);
  try {
    const bar = drawn.scene.getObjectByName("bar");
    assert.ok(bar !== undefined);
    drawn.scene.updateMatrixWorld(true);
    const { min, max } = new THREE.Box3().setFromObject(bar, true);
    assert.ok(Math.abs(max.y - 0.2) < 0.02, `bar top at ${max.y} m`);
    assert.ok(Math.abs(max.x - min.x - 1.15) < 0.02, `bar width ${max.x - min.x} m`);
  } finally {
    drawn.dispose();
  }
});
