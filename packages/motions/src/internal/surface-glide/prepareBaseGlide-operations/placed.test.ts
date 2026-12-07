import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { placed } from "./placed";

describe("prepareBaseGlide-operations/placed", () => {
  test("places the ankle so that rotating the local socket reproduces the site position", () => {
    const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const site = { position: { x: 2, y: 0.1, z: -1 }, rotation };
    const socket = { x: 0, y: -0.08, z: 0.15 };
    const foot = placed(site, socket);
    assert.equal(foot.rotation, rotation);
    // Round-trip: ankle + rotate(rotation, socket) === site.position.
    const roundTrip = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, socket),
    );
    assert.ok(AutoMovieEngineVector3.distance(roundTrip, site.position) < 1e-12);
    // +90 deg about +Y carries local +Z (0.15) to world +X (0.15), so ankle.x = 2 - 0.15 = 1.85.
    assert.ok(Math.abs(foot.ankle.x - 1.85) < 1e-12);
    assert.ok(Math.abs(foot.ankle.y - 0.18) < 1e-12);
    assert.ok(Math.abs(foot.ankle.z + 1) < 1e-12);
  });
});
