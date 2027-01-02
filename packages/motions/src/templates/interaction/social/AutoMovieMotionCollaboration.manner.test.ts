import type { IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

describe("Collaboration declarations under a manner", (): void => {
  test("bucketBrigadePass accepts drawn timing numbers across lift, pass and stack steps", (): void => {
    const draw = (key: string, mean: number) =>
      ({ type: "drawn" as const, law: "even" as const, key, mean, deviation: mean / 8, per: "occurrence" as const });
    const side = (id: string): IAutoMovieFrameReference =>
      ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } });
    const on = (table: string): IAutoMovieFrameReference =>
      ({ type: "offset", from: onPart(table, "top"), by: { position: ORIGIN, rotation: turnedBy("y", 0) } });
    const act = AutoMovieMotionCollaboration.bucketBrigadePass({
      id: "brigade", from: STAGE_START, bearings: [], balanced: [],
      items: [{
        lifts: {
          support: { a: on("source"), b: onPart("bucket", "bottom"), clear: 0.03 },
          grip: { a: onPart("one", "tip"), b: onPart("bucket", "top"), hold: OPEN },
          arrives: draw("lifts", 0.7), loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED,
        },
        passes: [{
          offers: { end: onPart("bucket", "middle"), target: worldAt({ x: 0, y: 0.95, z: 0.6 }), arrives: draw("offers", 0.6), stance: UNSTATED },
          dwell: draw("dwell", 0.2), receives: UNSTATED, returns: [],
          takes: { grip: { a: onPart("two", "tip"), b: side("bucket"), hold: OPEN }, closes: null, opens: null },
        }],
        stacks: {
          place: { a: on("goal"), b: onPart("bucket", "bottom"), clear: 0.03 },
          arrives: draw("stacks", 0.7), releases: draw("releases", 0.2), opens: null, returns: null, stays: null, pose: UNSTATED,
        },
      }],
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "brigade");
    assert.ok(act.statements.length > 0);
  });
});
