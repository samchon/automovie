import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExpression } from "./AutoMovieMotionExpression";

useStageCompiler();

describe("Faces and blinks", (): void => {
  test("the share of a face that shows stays a declared factor, and joints are not scaled", (): void => {
    const shown = AutoMovieMotionExpression.show({
      id: "smiles", from: STAGE_START, body: "a", intensity: 0.5, rises: 0.3, holds: 0.8, falls: 0.3,
      face: { intensity: 1, times: [0.3, 0.8, 0.3], shows: { mouthSmileLeft: 0.8 }, turns: { "head.flexion": 6 } },
    });
    let plays: IAutoMovieStagingStatement = shown;
    for (const id of ["way", "face", "way", "plays"]) {
      assert.ok(plays.type === "group");
      plays = plays.statements.find((statement) => statement.id === id) ?? assert.fail(id);
    }
    assert.ok(plays.type === "keys");
    const smile = { type: "sum", terms: [{ value: 0.8, factor: 0.5 }] };
    assert.deepEqual(plays.keys.map(({ values }) => values.map(({ value }) => value)), [[0, 0], [smile, 6], [smile, 6], [0, 0]]);
  });

  test("show observes rise/hold/fall envelope, trail lag/linger, blinks, and eye toward", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const face: AutoMovieMotionExpression.IExpression = {
      intensity: 1, times: [0.3, 0.8, 0.3],
      shows: { mouthSmileLeft: 0.8, mouthSmileRight: 0.8 },
      follow: { lag: 0.1, linger: 0.15, shows: { cheekSquintLeft: 0.6, cheekSquintRight: 0.6 } },
    };
    const played = playActs({
      seconds: 2.2, bodies: [{ ...body, fixed: true }], declarations: [declaration],
      statements: [AutoMovieMotionExpression.show({
        id: "smiles", from: STAGE_START, body: "a", face, intensity: 0.5,
        rises: 0.3, holds: 0.8, falls: 0.3,
        blinks: { at: 0.2, blinks: { count: 1, gap: 0.1, close: 0.08, dwell: 0.04, open: 0.1 } },
        toward: worldAt({ x: 0.3, y: 1.5, z: 2 }),
      })],
    });
    for (const [name, second] of [["shown", 0.3], ["leaves", 1.1], ["gone", 1.4], ["end", 1.55]] as const) {
      assertNear(played.second(`smiles/${name}`), second, name);
    }
    // Primary expression scaled by intensity 0.5: 0.8 * 0.5 = 0.4.
    assertNear(played.value("a", "mouthSmileLeft", 0), 0, "starts at 0", 0.02);
    assertNear(played.value("a", "mouthSmileLeft", 0.7), 0.4, "held at intensity * weight", 0.03);
    assertNear(played.value("a", "mouthSmileLeft", 1.4), 0, "gone at 1.4", 0.02);
    // Trail lags by 0.1 and lingers by 0.15: 0.6 * 0.5 = 0.3.
    assertNear(played.value("a", "cheekSquintLeft", 0.7), 0.3, "trail held", 0.03);
    assertNear(played.value("a", "cheekSquintLeft", 1.55), 0, "trail gone at end", 0.02);
    // Blink begins at shown (0.3) + 0.2 = 0.5, closes by 0.58, dwells through 0.62, opens by 0.72.
    assertNear(played.value("a", "eyeBlinkLeft", 0.6), 1, "blink shut during dwell", 0.05);
    assertNear(played.value("a", "eyeBlinkLeft", 0.75), 0, "blink open after", 0.05);
  });

  test("blink closes and opens both lids for the stated count and timings", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      seconds: 1.2, bodies: [{ ...body, fixed: true }], declarations: [declaration],
      statements: [AutoMovieMotionExpression.blink({
        id: "blinks", from: STAGE_START, body: "a",
        blinks: { count: 2, gap: 0.2, close: 0.08, dwell: 0.04, open: 0.1 },
      })],
    });
    // Blink 1: shut [0.08..0.12], open at 0.22; gap 0.2 -> Blink 2 starts 0.42, shut [0.50..0.54], open at 0.64.
    assertNear(played.second("blinks/end"), 0.64, "two-blink end");
    for (const side of ["Left", "Right"] as const) {
      assertNear(played.value("a", `eyeBlink${side}`, 0.10), 1, `first blink ${side}`, 0.05);
      assertNear(played.value("a", `eyeBlink${side}`, 0.30), 0, `open in gap ${side}`, 0.05);
      assertNear(played.value("a", `eyeBlink${side}`, 0.52), 1, `second blink ${side}`, 0.05);
      assertNear(played.value("a", `eyeBlink${side}`, 0.64), 0, `open at end ${side}`, 0.05);
    }
  });
});
