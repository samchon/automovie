import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { groomingFeatures } from "../../../../executable/cases/feature/groomingFeatures";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanGrooming as Grooming } from "./AutoMovieMotionHumanGrooming";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;

test("hair is tucked by either hand and a garment is drawn either way, on two unlike bodies", () => {
  playHumanOperand.keeps(groomingFeatures());
});

/** What the compiler refuses of one operation of a standing person. */
function refused(name: string, body: string, operation: IAutoMovieMotionHumanOperand): string[] {
  return playHumanOperand.refusals({
    name: `grooming-${name}-${body}`, location, performers: [{ subject: "a", body }],
    phases: [{ name: "approach", length: 0.6 }, { name: "there", length: 0.4 }, { name: "leave", length: 0.6 }],
    declare: () => [operation],
  }, session);
}

test("a contour no arm reaches, a garment that is not there and one that nobody holds are refused", () => {
  for (const body of BODIES) {
    assert.notDeepEqual(refused("sweep", body, Grooming.sweep<string>({
      effector: { type: "hand", side: "right", surface: "indexTip" },
      frame: { type: "proportional", of: { type: "site", site: "templeRight" }, axes: "heading" },
      path: { type: "polyline", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }] },
      start: "there", end: "leave",
    })), [], body);
    assert.notDeepEqual(refused("pinch", body, Grooming.pinch<string>({
      side: "right", target: { type: "site", entity: "coat", site: "hold" }, start: "approach", time: "there",
    })), [], body);
    assert.notDeepEqual(refused("draw", body, Grooming.draw<string>({
      prop: "coat", lead: "right", frame: { type: "link", link: "chest" },
      path: [{ time: "there", pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    })), [], body);
  }
});
