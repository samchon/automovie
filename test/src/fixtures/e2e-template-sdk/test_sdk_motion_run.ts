import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { sdkBody } from "./internal/sdkBody";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";
import { sdkStand } from "./internal/sdkStand";
import { sdkWalk } from "./internal/sdkWalk";

/** Play the installed stand and walk declarations without a scene or a film. */
export function test_sdk_motion_run(): void {
  const { moment } = sdkFrames;
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_run.ts",
    line: 18,
    column: 1,
  };
  const goal: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
  const within: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-run",
      location,
      end: moment("crosses/end", 0.5),
      people: [{ human: sdkBody("a"), at: { x: 0, z: 0 } }],
      statements: [
        sdkStand("a", location, moment("crosses/begin")),
        sdkWalk({
          id: "crosses",
          person: "a",
          location,
          from: moment("start", 0.5),
          at: { x: 0, z: 0 },
          metres: goal.z,
          steps: 4,
          seconds: 0.6,
          within,
        }),
      ],
    });
    const played: sdkPlay.IPlayed = sdkPlay(
      "stand, walk, stand",
      compiler,
      staging,
    );
    const end: number = played.motion.interval.end;
    assert.ok(played.second("crosses/begin") < played.second("crosses/land1"));
    assert.ok(played.second("crosses/land4") < played.second("crosses/end"));
    for (const second of [played.second("crosses/end"), end]) {
      const { position } = played.place("a", null, second);
      assert.ok(
        Math.hypot(position.x - goal.x, position.z - goal.z) <= within,
        `The walk ends away from its goal at ${JSON.stringify(position)}`,
      );
    }

    // A site that the body does not have is named, and what is sound still plays.
    const missing = compiler.staging.compile({
      staging: {
        ...staging,
        statements: [
          ...staging.statements,
          {
            type: "goal",
            id: "lost",
            location,
            when: { type: "moment", at: moment("start", 0.2) },
            aim: {
              type: "frame",
              in: { type: "world" },
              frame: sdkFrames.on("a", "leftFin"),
            },
          },
        ],
      },
    });
    assert.ok(!missing.success);
    assert.ok(missing.value);
    const finding = missing.errors.find(({ kind }) => kind === "reference");
    assert.ok(finding, JSON.stringify(missing.errors));
    assert.deepEqual(finding.sources[0], location);
    assert.ok(finding.fix.length > 0);
  } finally {
    compiler.close();
  }
}
