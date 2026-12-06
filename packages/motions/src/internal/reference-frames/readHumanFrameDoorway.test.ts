import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { readHumanFrameDoorway } from "./readHumanFrameDoorway";

const origin = { x: 0, y: 0, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const apertures = AutoMovieMotionHumanObject.prepareApertures({
  affordances: [{
    id: "sill",
    kind: "aperture",
    frame: {
      translation: origin,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    width: 0.9,
    height: 2.05,
  }],
})({ at: { x: 0, y: 0.15, z: 2 }, yaw: 0, fixed: true });
const entry: IAutoMovieMotionHumanObstacle = {
  subject: "entry",
  footprint: [
    { x: -2, y: 0, z: 1.8 },
    { x: 2, y: 0, z: 1.8 },
    { x: 2, y: 0, z: 2.2 },
    { x: -2, y: 0, z: 2.2 },
  ],
  bottom: 0,
  top: 3,
  apertures,
};

function from(z: number, obstacle: IAutoMovieMotionHumanObstacle = entry) {
  return {
    offset: 0,
    entry: { posture: { root: { x: 0, y: 0, z } } },
    obstacles: () => [obstacle],
  };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z)
      < 1e-12,
  );
}

test("reads the sill in the world and swaps the two faces for the opposite approach", (): void => {
  const direct = readHumanFrameDoorway(from(0), { obstacle: "entry" });
  const opposite = readHumanFrameDoorway(from(4), { obstacle: "entry" });
  assert(direct.success);
  assert(opposite.success);
  assert.equal(direct.width, 0.9);
  assert.equal(direct.height, 2.05);
  near(direct.near.position, { x: 0, y: 0.15, z: 1.8 });
  near(direct.far.position, { x: 0, y: 0.15, z: 2.2 });
  near(opposite.near.position, direct.far.position);
  near(opposite.far.position, direct.near.position);
  near(AutoMovieEngineQuaternion.rotateVector(direct.near.rotation, forward), forward);
  near(
    AutoMovieEngineQuaternion.rotateVector(opposite.near.rotation, forward),
    { x: 0, y: 0, z: -1 },
  );
});

test("requires an existing obstacle and an unambiguous aperture id", (): void => {
  const [main] = apertures;
  assert(main);
  const side = { ...main, id: "side", at: { ...main.at, x: 0.45 }, width: 0.6 };
  const ambiguous = { ...entry, apertures: [main, side] };
  const selected = readHumanFrameDoorway(from(0, ambiguous), {
    obstacle: "entry",
    aperture: "side",
  });
  assert(selected.success);
  assert.equal(selected.width, 0.6);
  near(selected.near.position, { x: 0.45, y: 0.15, z: 1.8 });

  for (const [context, props, kind, axis] of [
    [from(0), { obstacle: "missing" }, "participant", "obstacle"],
    [from(0), { obstacle: "entry", aperture: "missing" }, "affordance", "aperture"],
    [from(0, ambiguous), { obstacle: "entry" }, "affordance", "aperture"],
  ] as const) {
    const refusal = readHumanFrameDoorway(context, props);
    assert(!refusal.success);
    assert.equal(refusal.kind, kind);
    assert.equal(refusal.axis, axis);
  }
});
