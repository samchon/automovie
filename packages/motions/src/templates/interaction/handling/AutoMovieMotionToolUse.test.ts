import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionToolUse } from "./AutoMovieMotionToolUse";

const RAISED: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.55 };
const DOWN: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.5 };
const tip = onPart("arm", "tip");

describe("Repeated work with a held tool", (): void => {
  test.each([2, 4])("%d strokes are alike, and the tool goes back behind the last one", (count): void => {
    const played = playActs({
      seconds: 4, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionToolUse.useTool({
        id: "works", location, from: STAGE_START, bearings: [], balanced: [], ready: { end: tip, target: worldAt(RAISED), arrives: 0.8, stance: UNSTATED },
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
  });
});
