import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { armBase } from "../../../internal/test/staging/armBase";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionToolUse } from "./AutoMovieMotionToolUse";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const RAISED: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.55 };
const DOWN: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.5 };
const tip = onPart("arm", "tip");

describe("Repeated work with a held tool", (): void => {
  test.each([[0.45, null], [0.5, null], [0.45, 1], [0.5, 1]] as const)("a stroke is called off on the way down, bar length %s, sets %s", (length, sets) => {
    const run = (cut: boolean) => playActs({
      seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 0.9 } },
        AutoMovieMotionToolUse.useTool({
          id: "work", from: STAGE_START, ...(cut ? { until: { type: "instant" as const, id: "cut" } } : {}), bearings: [], balanced: [],
          ready: { end: tip, target: worldAt(RAISED), arrives: 0.8, stance: UNSTATED },
          stroke: {
            places: [{ end: tip, target: worldAt(DOWN), share: 0.4, sets }, { end: tip, target: worldAt(RAISED), share: 1, sets: null }],
            touches: [], period: { least: 0.5, most: 0.5 }, count: 2,
          },
          returns: null,
        }),
      ],
    });
    const control = run(false);
    const played = run(true);
    assertNear(distanceOf(played.frame("arm", "tip", 0.8).position, RAISED), 0, "ready before cut");
    assertNear(distanceOf(control.frame("arm", "tip", 1).position, DOWN), 0, "uncut stroke arrives");
    const target = control.frame("arm", "tip", 0.9, "left").position;
    assert.ok(target.y < RAISED.y - 0.001 && target.y > DOWN.y + 0.001, "descending at the cut");
    assertNear(distanceOf(played.frame("arm", "tip", 0.9, "left").position, target), 0, "cut keeps the incoming stroke");
    assertMovingCut(played, "arm", "tip", 0.9);
    assert.ok(played.frame("arm", "tip", 1).position.y > DOWN.y + 0.001, "the stroke stops short");
  });

  test.each([2, 4])("%d strokes are alike, and the tool goes back behind the last one", (count): void => {
    const played = playActs({
      seconds: 4, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionToolUse.useTool({
        id: "works", from: STAGE_START, bearings: [], balanced: [], ready: { end: tip, target: worldAt(RAISED), arrives: 0.8, stance: UNSTATED },
        stroke: { places: [{ end: tip, target: worldAt(DOWN), share: 0.4, sets: null }, { end: tip, target: worldAt(RAISED), share: 1, sets: null }], touches: [], period: { least: 0.5, most: 0.5 }, count },
        returns: { end: tip, target: worldAt(BACK), arrives: 0.6, stance: UNSTATED },
      })],
    });
    const done: number = 0.8 + 0.5 * count;
    for (const [name, second] of [["ready", 0.8], ["done", done], ["end", done + 0.6]] as const) assertNear(played.second(`works/${name}`), second, name);
    for (let stroke = 0; stroke < count; stroke++) {
      assertNear(distanceOf(played.frame("arm", "tip", 0.8 + 0.5 * stroke).position, RAISED), 0, `stroke ${stroke} begins`);
      assertNear(distanceOf(played.frame("arm", "tip", 1 + 0.5 * stroke).position, DOWN), 0, `stroke ${stroke} is down`);
    }
    assertNear(distanceOf(played.frame("arm", "tip", done + 0.6).position, BACK), 0, "it goes back");
    assertJoined(played, "arm", [null, "tip"], ["works/ready", "works/done", "works/end"]);
  });

  test.each([false, true, "balanced"] as const)("each stroke touches the work, and the act ends with the last one when the tool does not go back, bearing %s", (bearing): void => {
    const base = bearing === "balanced" ? armBase("taps", "arm", "solid") : null;
    const arm = placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } });
    const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.6 } });
    const played = playActs({
      seconds: 2.5, bodies: base ? [base.mount(arm), table, base.floor] : [arm, table],
      statements: [AutoMovieMotionToolUse.useTool({
        id: "taps", from: STAGE_START, bearings: base ? [base.bearing] : bearing ? [{ type: "stays", end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] : [], balanced: base?.balanced ?? [],
        ready: { end: tip, target: worldAt(RAISED), arrives: 0.6, stance: UNSTATED },
        stroke: {
          places: [{ end: tip, target: worldAt(RAISED), share: 1, sets: null }],
          touches: [{
            a: onPart("table", "top"), b: tip, from: 0.4, to: 0.6, sets: 1,
            begin: { over: 0, clear: 0.02 }, end: { over: 0, clear: 0.02 },
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          }],
          period: { least: 0.6, most: 0.6 }, count: 2,
        },
        returns: null,
      })],
    });
    if (bearing) assertRootBearing(played, "taps", "arm", 0);
    base?.check(played);
    const path = "taps/way/works/way/pass/touchSets0";
    const borders = played.motion.instants.filter(({ statement }) => statement.path.join("/") === path);
    assert.equal(borders.length, 2);
    const strokes = played.motion.events.filter(({ kind, statement }) => kind === "instant" && statement.path.join("/") === path);
    assert.deepEqual(strokes.map(({ statement }) => statement.passes), [[0], [1]]);
    for (const [pass, event] of strokes.entries()) assertNear(event.second, 1.2 + 0.6 * pass, `stroke ${pass} ends`, 1e-6);
    assertJoined(played, "arm", [null, "tip"], ["taps/ready", ...borders, "taps/done", "taps/end"]);
    assertNear(played.second("taps/done"), 1.8, "done");
    assertNear(played.second("taps/end"), 1.8, "end");
    for (const second of [0.9, 1.5]) assertNear(distanceOf(played.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.6 }), 0, `touch met at ${second}`);
  });
});
