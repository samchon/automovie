import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionContact,
  AutoMovieMotionPosture,
  AutoMovieMotionReach,
  type IAutoMovieMotionBend,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "./internal/sdkBody";
import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";
import { sdkStand } from "./internal/sdkStand";

/** Press a bell, inspect the played fingertip and diagnose what is declared wrongly. */
export function test_sdk_motion_author(): void {
  const { moment, near, on, stood, UNSTATED } = sdkFrames;
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_author.ts",
    line: 24,
    column: 1,
  };
  // Authored 30-degree heading and world landmark 0.45 m ahead, 0.15 m right.
  const bell: IAutoMovieVector3 = {
    x: 0.4950961894323342,
    y: 1.25,
    z: 0.6647114317029974,
  };
  const dwell: number = 0.3;
  const tip = on("a", "rightIndexTip");
  const palm = on("a", "rightPalm");
  // The other fingers are curled, so that one of them points.
  const curled = (["Middle", "Ring", "Little"] as const).flatMap(
    (digit): readonly IAutoMovieMotionBend[] =>
      ["Proximal", "Intermediate"].map((joint) => ({
        coordinate: { body: "a", of: `right${digit}${joint}`, axis: "flexion" },
        value: 70,
        spread: 5,
      })),
  );
  const presses = (clear: number): readonly IAutoMovieStagingGroup[] => [
    AutoMovieMotionContact.press({
      id: "rings",
      location,
      from: moment("start", 0.6),
      end: tip,
      force: null,
      clear,
      hold: near(40),
      sites: [{ on: on("bell", "top"), when: 0.5, lasts: dwell }],
    }),
    AutoMovieMotionPosture.show({
      id: "points",
      location,
      from: moment("rings/begin"),
      arrives: 0.3,
      lasts: moment("rings/leave0"),
      bends: [curled[0]!, ...curled.slice(1)],
    }),
    AutoMovieMotionReach.look({
      id: "looks",
      location,
      from: moment("rings/begin"),
      arrives: 0.3,
      lasts: moment("rings/leave0"),
      frame: on("a", "head"),
      axis: { x: 0, y: 0, z: 1 },
      toward: on("bell", "top"),
      within: 5,
      by: ["flexion", "twist"].flatMap((axis) =>
        ["neck", "head"].map((of) => ({ body: "a", of, axis })),
      ),
    }),
    AutoMovieMotionReach.bring({
      id: "returns",
      location,
      from: moment("rings/leave0"),
      arrives: 0.5,
      end: palm,
      target: stood(palm, moment("start")),
      stance: UNSTATED,
    }),
  ];
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const staging: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-author", location, end: moment("returns/end", 0.4),
      people: [{ human: sdkBody("a"), at: { x: 0.4, z: 0.2, facing: 30 } }],
      // The button looks at the person, against the heading.
      blocks: [{
        id: "bell", half: { x: 0.02, y: 0.01, z: 0.02 },
        top: {
          position: bell,
          rotation: { x: -0.6830127018922193, y: 0.18301270189221933, z: 0.18301270189221933, w: 0.6830127018922193 },
        },
      }],
      statements: [sdkStand("a", location, null), ...presses(0.01)],
    });
    const played: sdkPlay.IPlayed = sdkPlay(
      "a pressed bell",
      compiler,
      staging,
    );
    const [contact, leave] = [
      played.second("rings/contact0"),
      played.second("rings/leave0"),
    ];
    const { time } = staging.tolerance;
    assert.ok(Math.abs(played.second("rings/begin") - 0.6) <= time);
    assert.ok(Math.abs(contact - 1.1) <= time);
    assert.ok(Math.abs(leave - contact - dwell) <= time);
    for (const second of [contact, (contact + leave) / 2, leave]) {
      const { x, y, z } = played.place("a", "rightIndexTip", second).position;
      const miss: number = Math.hypot(x - bell.x, y - bell.y, z - bell.z);
      assert.ok(
        miss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        `The finger presses ${miss} m beside the bell at ${second} s`,
      );
    }

    // Each fault is named at the author's own line, and the rest still plays.
    const diagnose = (
      statements: IAutoMovieStaging["statements"],
      kind: string,
      value: unknown,
    ): void => {
      const outcome = compiler.staging.compile({
        staging: { ...staging, statements },
      });
      assert.ok(!outcome.success, kind);
      assert.ok(outcome.value, "What is sound still plays");
      const finding = outcome.errors.find(
        (error) => error.kind === kind && error.value === value,
      );
      assert.ok(finding, JSON.stringify(outcome.errors));
      assert.deepEqual(finding.sources[0], location);
      assert.ok(finding.fix.length > 0);
    };
    diagnose(
      [...staging.statements, sdkStand("a", location, null)],
      "duplicate",
      "aStands",
    );
    diagnose(
      [...staging.statements.slice(0, -4), ...presses(-0.01)],
      "range",
      -0.01,
    );
  } finally {
    compiler.close();
  }
}
