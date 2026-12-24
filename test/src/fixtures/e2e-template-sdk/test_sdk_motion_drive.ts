import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";

import { exportSedan } from "./internal/exportSedan";
import { sdkCruise } from "./internal/sdkCruise";
import { sdkDrive } from "./internal/sdkDrive";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";

/** A sedan drives straight on, and each wheel turns as far as its radius asks for. */
export function test_sdk_motion_drive(): void {
  const seconds: number = 1;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const model = exportSedan();
    const { wheels, rolls }: sdkDrive.IDrive = sdkDrive(compiler, model, "car");
    // The smallest wheel makes a quarter turn, so that no wheel turns past half a turn.
    const metres: number = (Math.min(...wheels.map(({ radius }) => radius)) * Math.PI) / 2;
    const staging = sdkStage(compiler, {
      id: "sdk-drive", end: sdkFrames.moment("start", seconds),
      things: [{ id: "car", model, at: { x: 0, y: 0, z: 0 } }],
      statements: rolls,
    });
    const played: sdkPlay.IPlayed = sdkPlay(
      "a sedan drives",
      compiler,
      sdkCruise(staging, [{ body: "car", speed: metres / seconds, seconds }]),
    );
    const { distance, angle } = staging.tolerance;
    const [from, to] = [0, seconds].map((second) => played.place("car", null, second).position.z) as [number, number];
    assert.ok(Math.abs(to - from - metres) <= 2 * distance, `The car went ${to - from} m`);
    for (const { spin, radius } of wheels) {
      const [begun, turned] = [0, seconds].map((second) =>
        played.place("car", `${spin}#tread`, second).rotation) as [IAutoMovieQuaternion, IAutoMovieQuaternion];
      const share: number = Math.abs(begun.x * turned.x + begun.y * turned.y + begun.z * turned.z + begun.w * turned.w);
      const degrees: number = (Math.acos(Math.min(1, share)) * 360) / Math.PI;
      // Each of both readings may miss by the tolerance of the staging.
      assert.ok(
        Math.abs(degrees - ((metres / radius) * 180) / Math.PI) <= 2 * angle,
        `${spin} turns ${degrees} degrees on ${metres} m`,
      );
    }
  } finally {
    compiler.close();
  }
}
