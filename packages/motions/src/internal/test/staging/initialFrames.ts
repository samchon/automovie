import type { IAutoMovieStagingBody } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import assert from "node:assert/strict";

import { partFrames } from "./partFrames";
import { stageWork } from "./stageWork";

/** Sweep one explicitly placed rig in its starting pose, without compiling an empty act. */
export function initialFrames({ rig: source, start }: IAutoMovieStagingBody): ReturnType<typeof partFrames> {
  assert.ok(source.type === "rig" && start?.in.type === "world" && start.frame === undefined && start.shift === undefined);
  stageWork.current()?.mark("admission", source.id);
  const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: source });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const rig = admitted.value;
  const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  for (const { of, axis, value } of start.values ?? []) {
    const index = rig.coordinates.findIndex((one) => one.of === of && (axis === undefined || one.axis === axis));
    assert.ok(index >= 0 && typeof value === "number", `Unknown start of ${of}`);
    values[index] = value;
  }
  stageWork.current()?.mark("sweep", source.id);
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {}, pose: { body: 0, root: start.place, values, velocity: null, rates: null },
  });
  if (!swept.success) assert.fail(JSON.stringify(swept.errors));
  return partFrames(rig, swept.value.frames);
}
