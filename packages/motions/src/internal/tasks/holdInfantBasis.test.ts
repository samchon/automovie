import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { holdInfantBasis } from "./holdInfantBasis";

describe("holdInfantBasis", () => {
  test("maps +Y to the infant line and +Z to the component of face orthogonal to line", () => {
    // Line along +X, oblique face with component along +X and +Z -> projected face is +Z.
    const line = { x: 1, y: 0, z: 0 };
    const face = { x: 0.6, y: 0, z: 0.8 };
    const q = holdInfantBasis(line, face);
    const up = AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 1, z: 0 });
    const forward = AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 0, z: 1 });
    assert.ok(AutoMovieEngineVector3.distance(up, line) < 1e-12);
    assert.ok(AutoMovieEngineVector3.distance(forward, { x: 0, y: 0, z: 1 }) < 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(up, forward)) < 1e-12);
  });
});
