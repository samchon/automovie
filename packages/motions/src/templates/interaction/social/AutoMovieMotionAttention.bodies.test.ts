import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertGaze } from "../../../internal/test/staging/assertGaze";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { gazeMiss } from "../../../internal/test/staging/gazeMiss";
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
    assertActJoins(played, "a", ["head", "chest", "leftEye", "rightEye"], ["attends/arrival", "attends/turned", "attends/end"]);
    for (const second of [played.second("attends/turned"), 0.75, 1])
      assertGaze(played, "a", { x: 1.5, y: 1.5, z: 1 }, second);
    // The stronger target is at the left, which is +X.
    const turned: number = played.value("a", "head", 0.5, "twist") + played.value("a", "neck", 0.5, "twist");
    assert.ok(turned > 20, `the head and the neck turn by ${turned}`);
    const trails: number = Math.max(...[0.2, 0.3, 0.4, 0.5].map((second) => Math.abs(played.value("a", "chest", second, "twist"))));
    assert.ok(trails > 0.5, `the chest trails by ${trails}`);
  });

  test.each([
    { rank: 1200, winner: "attends" },
    { rank: 800, winner: "other" },
    { rank: null, winner: "attends" },
  ])("the eyes and head follow $winner with competing rank $rank or the carrier alone", ({ rank, winner }): void => {
    const target = { x: 1.5, y: 1.5, z: 1 };
    const other = { ...target, x: -1.5 };
    const played = playActs({
      seconds: 1.6, bodies: [BODY],
      statements: [
        ...(rank !== null ? [AutoMovieMotionAttention.attend({
          ...START, id: "other", toward: worldAt(other), arrives: 0.25, follows: 0.25, lasts: 0.5, rank,
        })] : []),
        AutoMovieMotionAttention.attend({
          ...START, id: "attends", toward: worldAt(target), arrives: 0.25, follows: 0.25, lasts: 0.5, rank: 900,
          approach: { pace: { type: "eased", peak: 0.4 } },
          ...(rank === null ? { carrier: { delay: 0.1, factor: 0.4, ramp: 0.05, part: "chest" } } : {}),
        }),
      ],
    });
    for (const id of rank === null ? ["attends"] : ["attends", "other"]) {
      const names = ["arrival", "turned", "end"].map((moment) => id + "/" + moment);
      assertActJoins(played, "a", ["head", "leftEye", "rightEye"], names);
      assert.deepEqual(names.map((name) => played.second(name)), [0.25, 0.5, 1]);
    }
    const mark = winner === "attends" ? target : other;
    for (const second of [0.5, 0.75, 1]) {
      assertGaze(played, "a", mark, second);
      assert.ok(gazeMiss(played, "a", "head", mark, second) <= 15.5, "head outside the 15 degree cone and staging tolerance");
    }
    if (rank === null) return;
    const lost = winner === "attends" ? "other" : "attends";
    const missed = winner === "attends" ? other : target;
    for (const part of ["leftEye", "rightEye", "head"]) {
      const path = `${lost}/way/${part}/way/points`;
      const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === path)?.answers;
      const outside = gazeMiss(played, "a", part, missed, 0.75) - (part === "head" ? 15 : 1);
      assert.ok(outside > 0.5, path);
      const reported = answers?.some(({ interval, outcome }) =>
        interval.start <= 0.75 && interval.end >= 0.75 &&
        (outcome.type === "nearest" || outcome.type === "impossible") &&
        outcome.remains.unit === "deg" && Math.abs(outcome.remains.value) > 0);
      assert.ok(reported, JSON.stringify({ path, outside, answers }));
    }
  });

  test("a glance is over as soon as the head has turned", (): void => {
    const played = playActs({
      seconds: 1, bodies: [BODY],
      statements: [AutoMovieMotionAttention.attend({ ...START, id: "glances", toward: worldAt({ x: 1.5, y: 1.5, z: 1 }), arrives: 0.2, follows: 0.2, lasts: 0 })],
    });
    assertActJoins(played, "a", ["head", "leftEye", "rightEye"], ["glances/arrival", "glances/turned"]);
    assertJoined(played, "a", ["head"], ["glances/end"]);
    assertGaze(played, "a", { x: 1.5, y: 1.5, z: 1 }, played.second("glances/turned"));
    for (const moment of ["turned", "end"]) assertNear(played.second(`glances/${moment}`), 0.4, moment);
  });

  test("a simultaneous glance checks both eyes and the head at the same instant", (): void => {
    const played = playActs({
      seconds: 1, bodies: [BODY],
      statements: [AutoMovieMotionAttention.attend({ ...START, id: "glances", toward: worldAt({ x: 0.4, y: 1.5, z: 2 }), arrives: 0.3, follows: 0, lasts: 0 })],
    });
    const arrival = played.second("glances/arrival");
    assert.equal(played.second("glances/turned"), arrival);
    assert.equal(played.second("glances/end"), arrival);
    assertActJoins(played, "a", ["head", "leftEye", "rightEye"], ["glances/arrival"]);
    assertGaze(played, "a", { x: 0.4, y: 1.5, z: 2 }, arrival);
    for (const part of ["leftEye", "rightEye", "head"]) {
      const path = `glances/way/${part}/way/points`;
      const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === path)?.answers;
      assert.ok(answers?.length, path);
      for (const { interval, outcome } of answers) {
        assert.equal(outcome.type, "met", path);
        assert.equal(interval.start, arrival, path);
        assert.equal(interval.end, arrival, path);
      }
    }
  });

  test("the eyes go along with a target that crosses before them", (): void => {
    const played = playActs({
      seconds: 1.6, gravity: 0,
      bodies: [BODY, placeBox({ id: "ball", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.2, at: { x: -0.3, y: 1.5, z: 2 }, velocity: { x: 0.4, y: 0, z: 0 } })],
      statements: [AutoMovieMotionAttention.eyes({ ...START, id: "eyes", toward: onPart("ball", "middle"), arrives: 0.3, lasts: 1 })],
    });
    assertActJoins(played, "a", ["leftEye", "rightEye"], ["eyes/arrival", "eyes/end"]);
    // The ball goes from x -0.18 m to 0.22 m, 2 m ahead of the body, whose right eye is at x -0.03 m and 0.08 m ahead.
    for (const [second, x] of [[0.3, -0.18], [1.3, 0.22]] as const)
      assertNear(played.value("a", "rightEye", second, "twist"), (AutoMovieGeometryMath.atan2(x + 0.03, 2 - 0.08) * 180) / Math.PI, `twist at ${second} s`, 1.5);
  });

  test("an open-ended look follows a moving mark to the last instant", (): void => {
    const played = playActs({
      seconds: 1.6, gravity: 0,
      bodies: [BODY, placeBox({ id: "ball", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 0.2, at: { x: -0.3, y: 1.5, z: 2 }, velocity: { x: 0.4, y: 0, z: 0 } })],
      statements: [AutoMovieMotionAttention.eyes({ ...START, id: "eyes", toward: onPart("ball", "middle"), arrives: 0.3, lasts: null })],
    });
    assertActJoins(played, "a", ["leftEye", "rightEye"], ["eyes/arrival"]);
    for (const second of [0.3, 0.75, 1.6])
      assertGaze(played, "a", { x: -0.3 + 0.4 * second, y: 1.5, z: 2 }, second);
  });

  test("eyes that would have to look behind the head are told", (): void => {
    const target = { x: 0, y: 1.5, z: -2 };
    const { played, errors } = drawActs({
      seconds: 0.8, bodies: [BODY],
      statements: [AutoMovieMotionAttention.eyes({ ...START, id: "behind", toward: worldAt(target), arrives: 0.3, lasts: 0.3 })],
    });
    for (const eye of ["leftEye", "rightEye"]) {
      const path = `behind/way/${eye}/way/points`;
      const answers = played.report.statements.find(({ statement }) => statement.path.join("/") === path)?.answers ?? [];
      // An eye can twist only 40 degrees. Looking back past the head is outside that range.
      const answer = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible");
      assert.ok(answer, JSON.stringify({ path, answers, errors }));
      const { outcome: miss, worst, interval } = answer;
      assert.ok(miss.type === "nearest" || miss.type === "impossible", JSON.stringify({ path, answers, errors }));
      assert.ok(worst !== null && interval.start <= worst && worst <= interval.end, path);
      assert.equal(miss.remains.unit, "deg");
      assert.ok(Math.abs(miss.remains.value) > 0, JSON.stringify(miss));
      const outside = gazeMiss(played, "a", eye, target, worst) - 1;
      assert.ok(outside > 0.5, path);
      if (miss.type === "nearest")
        assertNear(Math.abs(miss.remains.value), outside, path + " reported angle", 0.5);
      else {
        assert.ok(miss.reason.trim().length > 0 && miss.against.length > 0, JSON.stringify(miss));
        assert.ok(Math.abs(miss.remains.value) <= outside + 0.5, path + " lower bound");
      }
      assert.ok(Math.abs(played.value("a", eye, 0.3, "twist")) <= 40, path);
    }
  });
});
