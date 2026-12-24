import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieMotionPosture } from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";

/** A door opens on its hinges as far as the act says, and its pull bar goes with the leaf. */
export function test_sdk_motion_hinge(): void {
  const { moment } = sdkFrames;
  const [swing, seconds] = [60, 1.2] as const;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging = sdkStage(compiler, {
      id: "sdk-hinge", end: moment("opens/end"),
      things: [{
        // A push plate has no latch that would hold the leaf.
        model: AutoMovieArchetypeDoor.create({ id: "door", kind: "hinged", hinge: "right", hardware: "plate", backset: 0.07 }, 1),
        at: { x: 0, y: 0, z: 0 }, fixed: true,
      }],
      statements: [AutoMovieMotionPosture.play({
        id: "opens", from: moment("start"), body: "door", pace: { type: "eased" },
        keys: [{ when: 0, values: [{ of: "hinge", value: 0 }] }, { when: seconds, values: [{ of: "hinge", value: swing }] }],
      })],
    });
    const played: sdkPlay.IPlayed = sdkPlay("a door opens", compiler, staging);
    const [shut, open] = [0, seconds].map((second) => played.place("door", "pull", second)) as [ReturnType<sdkPlay.IPlayed["place"]>, ReturnType<sdkPlay.IPlayed["place"]>];
    const [a, b]: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion] = [shut.rotation, open.rotation];
    const degrees: number = (Math.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))) * 360) / Math.PI;
    // Each of both readings may miss by the tolerance of the staging.
    assert.ok(Math.abs(degrees - swing) <= 2 * staging.tolerance.angle, `The leaf turns ${degrees} degrees`);
    assert.ok(open.position.z > shut.position.z, "The leaf opens toward the side it is pulled from");
  } finally {
    compiler.close();
  }
}
