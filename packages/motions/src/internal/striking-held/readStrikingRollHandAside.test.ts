import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readStrikingRollHandAside } from "./readStrikingRollHandAside";

test("returns a unit vector perpendicular to the axis, from up or, near vertical, from forward", () => {
  for (const along of [
    { x: 0, y: 0, z: 1 },
    { x: 0.6, y: 0.8, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0.1, y: -0.99, z: 0.1 },
  ]) {
    const aside = readStrikingRollHandAside(AutoMovieEngineVector3.normalize(along));
    assert.ok(Math.abs(AutoMovieEngineVector3.length(aside) - 1) < 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(aside, along)) < 1e-12);
  }
  // Forward along +z crossed with up (+y) points to -x.
  const aside = readStrikingRollHandAside({ x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(aside.x + 1) < 1e-12);
});
