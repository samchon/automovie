import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionToolUse } from "./AutoMovieMotionToolUse";

useStageCompiler();

const RAISED: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.55 };
const DOWN: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.5 };

describe("Tool use under a manner", (): void => {
  test("useTool varies its ready, stroke period and return times under a manner", (): void => {
    checkVaried({
      seconds: 3.0,
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { ready, period, returns }) => [AutoMovieMotionToolUse.useTool({
        id: checkVaried.actOf(who), from: STAGE_START, bearings: [], balanced: [],
        ready: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, RAISED)), arrives: ready, stance: UNSTATED },
        stroke: {
          places: [
            { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, DOWN)), share: 0.4, sets: null },
            { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, RAISED)), share: 1, sets: null },
          ],
          touches: [], period: { least: period, most: period }, count: 2,
        },
        returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED },
      })],
      numbers: {
        ready: checkVaried.span(0.7, "begin", "ready"),
        period: checkVaried.span(0.6, "ready", "done", 2),
        returns: checkVaried.span(0.5, "done", "end"),
      },
      holds: (played, who) => {
        const ready: number = checkVaried.secondOf(played, who, "ready");
        const done: number = checkVaried.secondOf(played, who, "done");
        const end: number = checkVaried.secondOf(played, who, "end");
        const step: number = (done - ready) / 2;
        for (let stroke = 0; stroke < 2; stroke++) {
          assertNear(distanceOf(played.frame(who, "tip", ready + step * stroke).position, checkVaried.placed(who, RAISED)), 0, `${who} stroke ${stroke} raised`);
          assertNear(distanceOf(played.frame(who, "tip", ready + step * (stroke + 0.4)).position, checkVaried.placed(who, DOWN)), 0, `${who} stroke ${stroke} down`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  });
});
