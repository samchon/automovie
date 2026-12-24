import { AutoMovieCompilerStaging } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { STAGE_START } from "./STAGE_START";

/**
 * Compile acts through the public SDK and read what is played.
 *
 * The staging begins at 0 with the moment `start`.
 *
 * @param props.seconds Its length.
 * @param props.gravity Metres per second squared downward. Absent, 9.81.
 */
export function playActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds: number;
  readonly gravity?: number;
}): IPlayedActs {
  const { bodies, statements, seconds, gravity = 9.81 } = props;
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", location: STAGE_LOCATION, tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, end: { type: "instant", id: "close" }, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, location: STAGE_LOCATION, at: { type: "second", second: 0 } },
      { type: "instant", id: "close", location: STAGE_LOCATION, at: { type: "second", second: seconds } },
      ...statements,
    ],
  };
  const session = new AutoMovieCompilerStaging();
  const compiled = session.compile({ staging });
  session.close();
  assert.ok(compiled.success, JSON.stringify(compiled));
  const motion: IAutoMovieStagedMotion = compiled.value.motion;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const read: IPlayedActs["frame"] = (id, part, second, side = "right") => {
    const index: number = motion.bodies.findIndex((body) => body.id === id);
    const rig = motion.bodies[index]?.rig;
    assert.ok(rig !== undefined, `no body ${id}`);
    const sample = player.value.read({ second, side }).bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
    const on = rig.rig.sites?.find((site) => site.id === part)?.on;
    const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
    assert.ok(link >= 0 && on?.type !== "loose", `${id} has no ${part}`);
    const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * link, 7 * link + 7);
    const frame = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
    return on === undefined ? frame : AutoMovieGeometryRigidTransform.prepareCompose(frame)(on.frame);
  };
  return {
    motion, frame: read,
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second) => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const place: number = motion.bodies[index]?.rig.coordinates.findIndex((coordinate) => coordinate.of === joint) ?? -1;
      const sample = player.value.read({ second }).bodies[index];
      assert.ok(place >= 0 && sample?.type === "present", `${id} has no ${joint} at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
}
