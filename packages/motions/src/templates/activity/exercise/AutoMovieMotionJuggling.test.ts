import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionJuggling } from "./AutoMovieMotionJuggling";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const ballTop = { type: "offset" as const, from: onPart("ball", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };
const place = (x: number): IAutoMovieVector3 => ({ x, y: 0.8, z: 0.6 });
const holds = (arm: string) => ({ a: onPart(arm, "tip"), b: ballTop, hold: OPEN, lead: 1 });
const catches = (arm: string) => ({ ...holds(arm), begin: { over: 0 } });
const stays = (arm: string, x: number) => ({ end: onPart(arm, "tip"), target: worldAt(place(x)), share: 0, until: 1, sets: null });

describe("Things that are thrown and caught", (): void => {
  test("juggle declares thrown, caught, and end moments around the repeated pattern cycle", (): void => {
    const act = AutoMovieMotionJuggling.juggle({
      id: "juggles",
      from: STAGE_START,
      prepares: 0.4,
      lasts: 0.3,
      stance: UNSTATED,
      before: [holds("one")],
      after: [catches("one")],
      pattern: {
        places: [stays("one", 0.3), stays("other", -0.3)],
        period: { least: 1.2, most: 1.2 },
        count: 2,
        touches: [
          { ...catches("one"), from: 0, to: 0.25, sets: null },
          { ...catches("other"), from: 0.5, to: 0.75, sets: null },
        ],
      },
    });
    const clock = secondsOf(act);
    assertNear(clock("thrown"), 0.4, "thrown");
    assertNear(clock("caught"), 2.8, "caught");
    assertNear(clock("end"), 3.1, "end");
    const cycle = findStatement(act, "way/pattern/way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 2 });
    assert.deepEqual(cycle.period, { least: 1.2, most: 1.2 });
  });
});
