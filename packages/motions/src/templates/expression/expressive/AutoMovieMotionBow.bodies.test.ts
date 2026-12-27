import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

useStageCompiler();

/** Degrees by which one place lies ahead of upright over another. */
const lean = (from: IAutoMovieVector3, to: IAutoMovieVector3): number => (AutoMovieGeometryMath.atan2(to.z - from.z, to.y - from.y) * 180) / Math.PI;

describe("Bowing and curtsying of a person", (): void => {
  test("a bow leans the trunk over feet that stay, and brings it upright again", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionBow.bow({
        id: "bows", from: STAGE_START, body: "a", still: 0.3, lowers: 0.7, stays: 0.4, rises: 0.6, degrees: 35, tolerance: 3,
      })],
    });
    for (const [name, second] of [["still", 0.3], ["low", 1.0], ["left", 1.4], ["risen", 2.0], ["end", 2.0]] as const) {
      assertNear(played.second(`bows/${name}`), second, name);
    }
    const trunk = (second: number): number => lean(played.frame("a", null, second).position, played.frame("a", "chest", second).position);
    assertNear(trunk(1), 35, "trunk lean at low", 4);
    for (const side of ["left", "right"] as const) {
      assertNear(distanceOf(played.frame("a", `${side}Sole`, 1.0).position, played.frame("a", `${side}Sole`, 0).position), 0, `${side} sole stays`, 0.01);
    }
    assertNear(trunk(2), 0, "trunk returns upright at risen", 6);
  });

  test("a curtsy sinks over a foot behind, and brings that foot home", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [body], declarations: [declaration],
      statements: [AutoMovieMotionBow.curtsy({
        id: "curtsies", from: STAGE_START, body: "a", still: 0.2, steps: 0.4, lowers: 0.5, stays: 0.3, rises: 0.5, settles: 0.3,
        behind: "right", sinks: 0.14, back: 0.3, across: 0.16,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["placed", 0.6], ["low", 1.1], ["left", 1.4], ["risen", 1.9], ["home", 2.3], ["settled", 2.6], ["end", 2.6]] as const) {
      assertNear(played.second(`curtsies/${name}`), second, name);
    }
    const startHipsY: number = played.frame("a", null, 0).position.y;
    const lowHipsY: number = played.frame("a", null, 1.1).position.y;
    assert.ok(lowHipsY < startHipsY - 0.08, "hips sink during curtsy");
    assertNear(played.frame("a", null, 2.6).position.y, startHipsY, "hips return at settled", 0.02);
    const startToes = played.frame("a", "rightToePads", 0).position;
    const placedToes = played.frame("a", "rightToePads", 1.1).position;
    assert.ok(placedToes.z < startToes.z - 0.15, "behind foot steps back");
    assertNear(distanceOf(played.frame("a", "rightToePads", 2.6).position, startToes), 0, "behind foot returns home", 0.02);
  });
});
