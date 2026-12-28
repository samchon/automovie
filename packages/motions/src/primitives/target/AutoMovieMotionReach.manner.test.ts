import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

useStageCompiler();

const PAIR = ["named", "beside"] as const;
const SECOND = 0.001001;
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 4);
const beside = (who: checkManner.Who, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: xOf(who) + x, y, z });
const arm = (id: checkManner.Who) => placeReacher({ id, length: 0.5, at: beside(id, ORIGIN) });

describe("AutoMovieMotionReach under a manner", (): void => {
  test("a manner draws when bring arrives and how long it stays", (): void => {
    const place: IAutoMovieVector3 = { x: 0.1, y: 0.85, z: 0.6 };
    checkManner({
      seconds: 2.2,
      body: arm,
      drawn: { arrives: { mean: 0.8, spread: 0.2, error: SECOND }, stays: { mean: 0.5, spread: 0.15, error: SECOND } },
      act: (who, { arrives, stays }) => [AutoMovieMotionReach.bring({
        id: `${who} brings`, from: STAGE_START, end: onPart(who, "tip"), target: worldAt(beside(who, place)), arrives, stays, stance: UNSTATED,
      })],
      read: (played, who) => {
        const [arrival, end] = [played.second(`${who} brings/arrival`), played.second(`${who} brings/end`)];
        return { arrives: arrival, stays: end - arrival };
      },
      holds: (played, who) => {
        const [arrival, end] = [played.second(`${who} brings/arrival`), played.second(`${who} brings/end`)];
        for (const second of [arrival, (arrival + end) / 2, end])
          assertNear(distanceOf(played.frame(who, "tip", second).position, beside(who, place)), 0, `${who} at target at ${second}`);
      },
    });
  });

  test("a manner draws the arrival times of through, and each target is met", (): void => {
    const firstPlace = reacherTip(0.5, { turn: 10, lift: 50, bend: -100 });
    const secondPlace = reacherTip(0.5, { turn: 35, lift: 25, bend: -60 });
    checkManner({
      seconds: 2,
      body: arm,
      drawn: { first: { mean: 0.6, spread: 0.12, error: SECOND }, second: { mean: 0.6, spread: 0.12, error: SECOND } },
      act: (who, { first, second }) => [AutoMovieMotionReach.through({
        id: `${who} passes`, from: STAGE_START,
        targets: [
          { end: onPart(who, "tip"), target: worldAt(beside(who, firstPlace)), arrives: first, stance: UNSTATED },
          { end: onPart(who, "tip"), target: worldAt(beside(who, secondPlace)), arrives: second, stance: UNSTATED },
        ],
      })],
      read: (played, who) => {
        const [a0, a1] = [played.second(`${who} passes/arrival0`), played.second(`${who} passes/arrival1`)];
        return { first: a0, second: a1 - a0 };
      },
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", played.second(`${who} passes/arrival0`)).position, beside(who, firstPlace)), 0, `${who} first target`);
        assertNear(distanceOf(played.frame(who, "tip", played.second(`${who} passes/arrival1`)).position, beside(who, secondPlace)), 0, `${who} second target`);
      },
    });
  });

  test("a manner draws the period of repeat, and every pass meets its place", (): void => {
    const place = reacherTip(0.5, { turn: 0, lift: 55, bend: -90 });
    checkManner({
      seconds: 2.6,
      body: arm,
      drawn: { period: { mean: 1, spread: 0.15, error: SECOND } },
      act: (who, { period }) => [AutoMovieMotionReach.repeat({
        id: `${who} cycles`, from: STAGE_START, period: { least: period, most: period }, count: 2, touches: [],
        places: [{ end: onPart(who, "tip"), target: worldAt(beside(who, place)), share: 0.5, until: 0.7, sets: null }],
      })],
      read: (played, who) => ({ period: played.second(`${who} cycles/end`) / 2 }),
      holds: (played, who) => {
        const period = played.second(`${who} cycles/end`) / 2;
        for (const pass of [0, 1])
          assertNear(distanceOf(played.frame(who, "tip", (pass + 0.6) * period).position, beside(who, place)), 0, `${who} pass ${pass}`);
      },
    });
  });

  test("a manner draws when look arrives and how long it points at the target", (): void => {
    checkManner({
      seconds: 2,
      props: PAIR.map((who) => placeBox({ id: `mark of ${who}`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: beside(who, { x: 0.5, y: 1.2, z: 2 }) })),
      body: (id) => placeReacher({ id, length: 0.4, at: beside(id, ORIGIN) }),
      drawn: { arrives: { mean: 0.7, spread: 0.15, error: SECOND }, lasts: { mean: 0.5, spread: 0.15, error: SECOND } },
      act: (who, { arrives, lasts }) => [AutoMovieMotionReach.look({
        id: `${who} looks`, from: STAGE_START, frame: onPart(who, "tip"), axis: { x: 0, y: 1, z: 0 },
        toward: onPart(`mark of ${who}`, "middle"), within: 2, arrives, lasts,
      })],
      read: (played, who) => {
        const [arrival, end] = [played.second(`${who} looks/arrival`), played.second(`${who} looks/end`)];
        return { arrives: arrival, lasts: end - arrival };
      },
      holds: (played, who) => {
        const [arrival, end] = [played.second(`${who} looks/arrival`), played.second(`${who} looks/end`)];
        for (const second of [arrival, (arrival + end) / 2, end]) {
          const { position, rotation: { x, y, z, w } } = played.frame(who, "tip", second);
          const { position: box } = played.frame(`mark of ${who}`, "middle", second);
          const axis = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as const;
          const way = [box.x - position.x, box.y - position.y, box.z - position.z] as const;
          const angle = (AutoMovieGeometryMath.acos((axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
          assert.ok(angle <= 2.5, `${who} misses by ${angle} deg at ${second}`);
        }
      },
    });
  });

  test("a manner draws how long apart stays in force, and the arm keeps clear of the wall", (): void => {
    const goal = reacherTip(0.5, { turn: 40, lift: 20, bend: -40 });
    checkManner({
      seconds: 2.5,
      props: PAIR.map((who) => placeBox({ id: `wall of ${who}`, half: { x: 0.02, y: 0.7, z: 0.15 }, mass: null, at: beside(who, { x: 0, y: 0.2, z: 0.8 }) })),
      body: (id) => placeReacher({ id, length: 0.5, at: beside(id, ORIGIN), values: { turn: -40, lift: 20, bend: -40 } }),
      drawn: { lasts: { mean: 1.8, spread: 0.2, error: SECOND } },
      act: (who, { lasts }) => [
        AutoMovieMotionReach.apart({
          id: `${who} clears`, from: STAGE_START, a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: [`wall of ${who}`] },
          margin: 0.03, yields: "a", lasts,
        }),
        AutoMovieMotionReach.bring({
          id: `${who} goes`, from: STAGE_START, end: onPart(who, "tip"), target: worldAt(beside(who, goal)), arrives: 1.5, stance: UNSTATED,
        }),
      ],
      read: (played, who) => ({ lasts: played.second(`${who} clears/end`) }),
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", 1.5).position, beside(who, goal)), 0, `${who} reaches target`);
        for (let step = 0; step <= 150; step += 5) {
          const { x, y, z } = played.frame(who, "tip", step / 100).position;
          const gap = AutoMovieGeometryMath.hypot(Math.max(0, Math.abs(x - xOf(who)) - 0.02), Math.max(0, y - 0.9), Math.max(0, Math.abs(z - 0.8) - 0.15));
          assert.ok(gap >= 0.029, `${who} gap ${gap} m at ${step / 100}`);
        }
      },
    });
  });
});
