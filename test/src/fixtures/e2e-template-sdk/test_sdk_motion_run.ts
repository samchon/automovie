import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { sdkBody } from "./internal/sdkBody";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkSource } from "./internal/sdkSource";
import { sdkStage } from "./internal/sdkStage";
import { sdkStand } from "./internal/sdkStand";
import { sdkWalk } from "./internal/sdkWalk";

/** Play the installed stand and walk declarations without a scene or a film. */
export function test_sdk_motion_run(): void {
  const { moment } = sdkFrames;
  const goal: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
  const within: number = MISS;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-run",
      end: moment("crosses/end", 0.5),
      people: [{ human: sdkBody("a"), at: { x: 0, z: 0 } }],
      statements: [
        sdkStand("a", moment("crosses/begin")),
        sdkWalk({
          id: "crosses",
          person: "a",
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
    sdkSource(finding.sources[0], 'type: "goal"');
    assert.ok(finding.fix.length > 0);
  } finally {
    compiler.close();
  }
}

/** Metres that a held place may miss its target. */
const MISS: number = 0.005;
