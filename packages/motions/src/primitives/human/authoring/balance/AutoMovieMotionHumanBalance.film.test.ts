import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingEvent, actingMoves } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanBalance } from "./AutoMovieMotionHumanBalance";

const session = motionSession.file();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const HIPS = { type: "joint", bone: "hips" } as const;

function shifted(name: string, body: string, by: number, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand({
    name: `balance-shift-${name}-${body}`, performers: [{ subject: "a", body }], promises,
    phases: [{ name: "move", length: 0.8 }, { name: "shifted", length: 0.5, event: true }, { name: "back", length: 0.8, event: true }],
    declare: () => [AutoMovieMotionHumanBalance.lateralShift({
      by, start: "start", end: "end", rise: { start: "start", end: "shifted" }, fall: { start: "back", end: "end" },
    })],
  }, session);
}

test("the hips go the stated way to either side over soles that stay, and come back", () => {
  for (const body of ["m-average", "f-small"])
    for (const [name, by] of [["left", 0.06], ["right", -0.06]] as const)
      assert.deepEqual(shifted(name, body, by, [
        {
          type: "travel", point: HIPS, from: actingEvent("start"), to: actingEvent("shifted"), along: { x: 1, y: 0, z: 0 },
          minimum: by - SITE, maximum: by + SITE,
        },
        { type: "travel", point: HIPS, from: actingEvent("shifted"), to: actingEvent("back"), maximum: SITE },
        { type: "travel", point: HIPS, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
        actingMoves("soleLeft", "start", "shifted", { maximum: SITE }), actingMoves("soleRight", "start", "shifted", { maximum: SITE }),
      ]), [], `${name} ${body}`);
});

test("a shift past the feet is refused", () => {
  assert.notDeepEqual(shifted("past-the-feet", "m-average", 0.8, [actingMoves("soleLeft", "start", "end", { maximum: SITE })]), []);
});
