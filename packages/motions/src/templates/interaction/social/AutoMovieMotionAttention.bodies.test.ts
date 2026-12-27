import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

useStageCompiler();

const BODY = { ...placeGesturer("a"), fixed: true };
const START = { from: STAGE_START, body: "a" } as const;

describe("Eyes and a head that turn to something", (): void => {
  test("the head follows the eyes to the stronger one of two targets, and the chest trails it", (): void => {
    const played = playActs({
      seconds: 1.6, bodies: [BODY],
      statements: [
        AutoMovieMotionAttention.attend({ ...START, id: "low", toward: worldAt({ x: -1.5, y: 1.5, z: 1 }), arrives: 0.25, follows: 0.25, lasts: 0.5, rank: 1200 }),
        AutoMovieMotionAttention.attend({
          ...START, id: "attends", toward: worldAt({ x: 1.5, y: 1.5, z: 1 }), arrives: 0.25, follows: 0.25, lasts: 0.5, rank: 900,
          approach: { pace: { type: "eased", peak: 0.4 } }, carrier: { delay: 0.1, factor: 0.4, ramp: 0.05, part: "chest" },
        }),
      ],
    });
    for (const [moment, second] of Object.entries({ arrival: 0.25, turned: 0.5, end: 1 })) assertNear(played.second(`attends/${moment}`), second, moment);
    // The stronger target is at the left, which is +X.
    const turned: number = played.value("a", "head", 0.5, "twist") + played.value("a", "neck", 0.5, "twist");
    assert.ok(turned > 20, `the head and the neck turn by ${turned}`);
    const trails: number = Math.max(...[0.2, 0.3, 0.4, 0.5].map((second) => Math.abs(played.value("a", "chest", second, "twist"))));
    assert.ok(trails > 0.5, `the chest trails by ${trails}`);
  });

  test("a glance is over as soon as the head has turned", (): void => {
    const played = playActs({
      seconds: 1, bodies: [BODY],
      statements: [AutoMovieMotionAttention.attend({ ...START, id: "glances", toward: worldAt({ x: 1.5, y: 1.5, z: 1 }), arrives: 0.2, follows: 0.2, lasts: 0 })],
    });
    for (const moment of ["turned", "end"]) assertNear(played.second(`glances/${moment}`), 0.4, moment);
  });

  test("the eyes go along with a target that crosses before them", (): void => {
    const played = playActs({
      seconds: 1.6, gravity: 0,
      bodies: [BODY, placeBox({ id: "ball", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.2, at: { x: -0.3, y: 1.5, z: 2 }, velocity: { x: 0.4, y: 0, z: 0 } })],
      statements: [AutoMovieMotionAttention.eyes({ ...START, id: "eyes", toward: onPart("ball", "middle"), arrives: 0.3, lasts: 1 })],
    });
    // The ball goes from x -0.18 m to 0.22 m, 2 m ahead of the body, whose right eye is at x -0.03 m and 0.08 m ahead.
    for (const [second, x] of [[0.3, -0.18], [1.3, 0.22]] as const)
      assertNear(played.value("a", "rightEye", second, "twist"), (AutoMovieGeometryMath.atan2(x + 0.03, 2 - 0.08) * 180) / Math.PI, `twist at ${second} s`, 1.5);
  });

  test("eyes that would have to look behind the head are told", (): void => {
    const { played, errors } = drawActs({
      seconds: 0.8, bodies: [BODY],
      statements: [AutoMovieMotionAttention.eyes({ ...START, id: "behind", toward: worldAt({ x: 0, y: 1.5, z: -2 }), arrives: 0.3, lasts: 0.3 })],
    });
    for (const eye of ["leftEye", "rightEye"]) {
      const path = `behind/way/${eye}/way/points`;
      const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === path)?.answers ?? [];
      // An eye can twist only 40 degrees. Looking back past the head is outside that range.
      const miss = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
      assert.ok(miss?.type === "nearest" || miss?.type === "impossible", JSON.stringify({ path, answers, errors }));
      assert.ok(Math.abs(miss.remains.value) > 0, JSON.stringify(miss));
      assert.ok(Math.abs(played.value("a", eye, 0.3, "twist")) <= 40, path);
    }
  });
});
