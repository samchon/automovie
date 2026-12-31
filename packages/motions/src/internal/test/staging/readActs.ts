import type { IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";

import { STAGE_GRAVITY } from "./STAGE_GRAVITY";
import { stageMoments } from "./stageMoments";

/**
 * Read acts with the engine as a compilation first does, without solving anything.
 *
 * A compiler session copies what it is given. This reads the very objects that the builders made,
 * so that a property they hand over can tell how often the engine asks for it.
 */
export function readActs(bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[]) {
  const rigs = Object.fromEntries(bodies.map(({ id, rig }) => {
    assert.ok(rig.type === "rig", `${id} is no rig`);
    return [id, AutoMovieKinematicsRigAdmission.admit({ rig }).value];
  }));
  const read = AutoMovieKinematicsStagingReading.read({
    rigs,
    staging: {
      type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -STAGE_GRAVITY, z: 0 }, clearance: null, report: [], bodies,
      statements: [...stageMoments(undefined), ...statements],
    },
  });
  assert.ok(read.success, JSON.stringify(read.success ? null : read.errors));
  return read.value;
}
