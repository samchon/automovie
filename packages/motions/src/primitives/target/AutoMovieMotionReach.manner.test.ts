import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const PAIR = ["named", "beside"] as const;
const arm = (id: checkVaried.Who) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });

/** The arm keeps its pose and its rates on both sides of the moments of its act. */
const joins = (played: Required<IPlayedActs>, who: checkVaried.Who, ...moments: readonly string[]): void =>
  assertJoined(played, who, ["tip"], moments.map((moment) => `${actOf(who)}/${moment}`));

/** Degrees by which the tip misses the mark of its arm. */
function missOf(played: Required<IPlayedActs>, who: checkVaried.Who, second: number): number {
  const { position, rotation: { x, y, z, w } } = played.frame(who, "tip", second);
  const { position: box } = played.frame(`mark of ${who}`, "middle", second);
  const axis = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as const;
  const way = [box.x - position.x, box.y - position.y, box.z - position.z] as const;
  return (AutoMovieGeometryMath.acos((axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
}

describe("AutoMovieMotionReach under a manner", (): void => {
  test("a manner varies when bring arrives and how long it stays", (): void => {
    const place: IAutoMovieVector3 = { x: 0.1, y: 0.85, z: 0.6 };
    checkVaried({
      seconds: 2.2,
      body: arm,
      numbers: { arrives: span(0.8, "begin", "arrival"), stays: span(0.5, "arrival", "end") },
      act: (who, { arrives, stays }) => [AutoMovieMotionReach.bring({
        id: actOf(who), from: { ...STAGE_START, offset: 0.2 }, end: onPart(who, "tip"), target: worldAt(placed(who, place)), arrives, stays, stance: UNSTATED,
      })],
      holds: (played, who) => {
        const [arrival, end] = [secondOf(played, who, "arrival"), secondOf(played, who, "end")];
        for (const second of [arrival, (arrival + end) / 2, end])
          assertNear(distanceOf(played.frame(who, "tip", second).position, placed(who, place)), 0, `${who} at target at ${second}`);
        joins(played, who, "begin", "arrival", "end");
      },
    });
  });

  test("a manner varies the arrival times of through, and each target is met without a stop", (): void => {
    const firstPlace = reacherTip(0.5, { turn: 10, lift: 50, bend: -100 });
    const secondPlace = reacherTip(0.5, { turn: 35, lift: 25, bend: -60 });
    checkVaried({
      seconds: 2,
      body: arm,
      numbers: { first: span(0.6, "begin", "arrival0"), second: span(0.6, "arrival0", "arrival1") },
      act: (who, { first, second }) => [AutoMovieMotionReach.through({
        id: actOf(who), from: STAGE_START,
        targets: [
          { end: onPart(who, "tip"), target: worldAt(placed(who, firstPlace)), arrives: first, stance: UNSTATED },
          { end: onPart(who, "tip"), target: worldAt(placed(who, secondPlace)), arrives: second, stance: UNSTATED },
        ],
      })],
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "arrival0")).position, placed(who, firstPlace)), 0, `${who} first target`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "arrival1")).position, placed(who, secondPlace)), 0, `${who} second target`);
        const first = secondOf(played, who, "arrival0");
        const at = played.frame(who, "tip", first).position;
        for (const step of [-0.001, 0.001]) {
          const other = played.frame(who, "tip", first + step).position;
          const speed = distanceOf(at, other) / Math.abs(step);
          assert.ok(speed > 0.05, `${who} stops at the first target at ${speed} m/s`);
        }
        joins(played, who, "arrival0", "arrival1");
      },
    });
  });

  test("a manner varies the period of repeat, and every pass meets its place and hands over to the next", (): void => {
    const place = reacherTip(0.5, { turn: 0, lift: 55, bend: -90 });
    checkVaried({
      seconds: 2.6,
      body: arm,
      // One draw for the body, so the border lies where the first pass ends.
      numbers: { period: { ...span(1, "cycles/begin", "cycles/end", 2), per: "body" } },
      act: (who, { period }) => [{
        type: "group", id: actOf(who),
        statements: [
          AutoMovieMotionReach.repeat({
            id: "cycles", from: STAGE_START, period: { least: period, most: period }, count: 2, touches: [],
            places: [{ end: onPart(who, "tip"), target: worldAt(placed(who, place)), share: 0.5, until: 0.7, sets: null }],
          }),
          after("border", STAGE_START, period),
        ],
      }],
      holds: (played, who) => {
        const period = secondOf(played, who, "cycles/end") / 2;
        assertNear(secondOf(played, who, "border"), period, `${who} border of the passes`);
        for (const pass of [0, 1])
          assertNear(distanceOf(played.frame(who, "tip", (pass + 0.6) * period).position, placed(who, place)), 0, `${who} pass ${pass}`);
        joins(played, who, "border", "cycles/end");
      },
    });
  });

  test("a manner varies when look arrives, how long it points at the target and how far it may miss", (): void => {
    checkVaried({
      seconds: 2,
      props: PAIR.map((who) => placeBox({ id: `mark of ${who}`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: placed(who, { x: 0.5, y: 1.2, z: 2 }) })),
      body: (id) => placeReacher({ id, length: 0.4, at: placed(id, ORIGIN) }),
      numbers: {
        arrives: span(0.7, "begin", "arrival"), lasts: span(0.5, "arrival", "end"),
        // The least turn that satisfies the wish ends at the greatest miss that it allows.
        within: { mean: 4, spread: 2, error: 0.501, read: (played, who) => missOf(played, who, secondOf(played, who, "arrival")) },
      },
      act: (who, { arrives, lasts, within }) => [AutoMovieMotionReach.look({
        id: actOf(who), from: STAGE_START, frame: onPart(who, "tip"), axis: { x: 0, y: 1, z: 0 },
        toward: onPart(`mark of ${who}`, "middle"), within, arrives, lasts,
      })],
      holds: (played, who) => {
        const [arrival, end] = [secondOf(played, who, "arrival"), secondOf(played, who, "end")];
        for (const second of [arrival, (arrival + end) / 2, end])
          assert.ok(missOf(played, who, second) <= 6.5, `${who} misses by ${missOf(played, who, second)} deg at ${second}`);
        joins(played, who, "arrival", "end");
      },
    });
  });

  test("a manner varies how long apart stays in force, and the arm keeps clear of the wall", (): void => {
    const goal = reacherTip(0.5, { turn: 40, lift: 20, bend: -40 });
    checkVaried({
      seconds: 2.5,
      props: PAIR.map((who) => placeBox({ id: `wall of ${who}`, half: { x: 0.02, y: 0.7, z: 0.15 }, mass: null, at: placed(who, { x: 0, y: 0.2, z: 0.8 }) })),
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN), values: { turn: -40, lift: 20, bend: -40 } }),
      numbers: { lasts: span(1.8, "begin", "end") },
      act: (who, { lasts }) => [
        AutoMovieMotionReach.apart({
          id: actOf(who), from: STAGE_START, a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: [`wall of ${who}`] },
          margin: 0.03, yields: "a", lasts,
        }),
        AutoMovieMotionReach.bring({
          id: `${who} goes`, from: STAGE_START, end: onPart(who, "tip"), target: worldAt(placed(who, goal)), arrives: 1.5, stance: UNSTATED,
        }),
      ],
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", 1.5).position, placed(who, goal)), 0, `${who} reaches target`);
        for (let step = 0; step <= 150; step += 5) {
          const { x, y, z } = played.frame(who, "tip", step / 100).position;
          const gap = AutoMovieGeometryMath.hypot(Math.max(0, Math.abs(x - placed(who, ORIGIN).x) - 0.02), Math.max(0, y - 0.9), Math.max(0, Math.abs(z - 0.8) - 0.15));
          assert.ok(gap >= 0.029, `${who} gap ${gap} m at ${step / 100}`);
        }
        joins(played, who, "end");
      },
    });
  });
});
