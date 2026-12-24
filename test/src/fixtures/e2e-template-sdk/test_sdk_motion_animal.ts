import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { sdkCruise } from "./internal/sdkCruise";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";
import { sdkTrot } from "./internal/sdkTrot";

/** A dog trots two strides ahead, and a foot that stands does not slide. */
export function test_sdk_motion_animal(): void {
  const strides: number = 2;
  const seconds: number = strides * sdkTrot.STRIDE;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const played: sdkPlay.IPlayed = sdkPlay("a dog trots", compiler, sdkCruise(
      sdkStage(compiler, {
        id: "sdk-animal", end: sdkFrames.moment("start", seconds),
        things: [{
          model: AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, id: "dog" }, 1),
          at: { x: 0, y: 0, z: 0 },
        }],
        statements: [sdkTrot.steps({ id: "trots", dog: "dog", strides })],
      }),
      [{ body: "dog", speed: sdkTrot.SPEED, seconds }],
    ));
    const moved = (part: string | null, second: number): IAutoMovieVector3 => {
      const [from, to] = [0, second].map((at) => played.place("dog", part, at).position) as [IAutoMovieVector3, IAutoMovieVector3];
      return { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    };
    const way: IAutoMovieVector3 = moved(null, seconds);
    assert.ok(Math.abs(way.z - sdkTrot.SPEED * seconds) <= MISS, `The dog went ${way.z} m`);
    // Both are in the middle of their stance at the start and stand for a tenth of a second more.
    for (const foot of ["leftFore", "rightHind"]) {
      const { x, y, z } = moved(foot, 0.1);
      assert.ok(Math.hypot(x, y, z) <= MISS, `${foot} slides ${Math.hypot(x, y, z)} m`);
    }
  } finally {
    compiler.close();
  }
}

/** Metres that a held place may miss its target. */
const MISS: number = 0.005;
