import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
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
import { AutoMovieMotionGrappling } from "./AutoMovieMotionGrappling";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.4 };
const holder = onPart("holder", "tip");
const partner = onPart("partner", "tip");
const bodies = [
  placeReacher({ id: "holder", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
  placeReacher({ id: "partner", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180, values: { turn: 20 } }),
];
/** What is common to all three: the holder comes to where the partner is. */
const takes = {
  id: "takes", location, from: STAGE_START, holds: [{ grip: { a: holder, b: partner, hold: OPEN, lead: 0 }, closes: null }], arrives: 1, loads: 0.2, stance: UNSTATED,
  returns: [{ end: holder, target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
} as const;
const assertHeld = (played: ReturnType<typeof playActs>, seconds: readonly number[]): void => {
  for (const second of seconds) assertNear(distanceOf(played.frame("holder", "tip", second, "left").position, played.frame("partner", "tip", second, "left").position), 0, `held at ${second}`);
};

describe("Bodies that take hold of each other", (): void => {
  test.each([
    ["a hold that lasts", AutoMovieMotionGrappling.clinch({ ...takes, lasts: 0.6 })],
    ["a hold that fails to move anything", AutoMovieMotionGrappling.grapple({ ...takes, outcome: { type: "denied", lasts: 0.6 } })],
  ])("%s leaves the partner where it is and lets go", (_, statement): void => {
    const played = playActs({ seconds: 2.5, bodies, statements: [statement] });
    for (const [name, second] of [["contact", 1], ["closed", 1.2], ["leaves", 1.8], ["end", 2.3]] as const) assertNear(played.second(`takes/${name}`), second, name);
    assertHeld(played, [1, 1.2, 1.5, 1.8]);
    const start: IAutoMovieVector3 = played.frame("partner", "tip", 0).position;
    for (const second of [1, 1.5, 1.8]) assertNear(distanceOf(played.frame("partner", "tip", second).position, start), 0, `the partner stays at ${second}`);
    assertNear(distanceOf(played.frame("holder", "tip", 2.3).position, BACK), 0, "the holder comes back");
  });

  test("a hold draws the partner to a place, keeps it there and lets go", (): void => {
    const place: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.6 };
    const played = playActs({
      seconds: 3, bodies,
      statements: [AutoMovieMotionGrappling.grapple({
        ...takes, outcome: { type: "moves", places: [{ end: partner, target: worldAt(place), arrives: 0.8, stance: UNSTATED }], stays: 0.3 },
      })],
    });
    for (const [name, second] of [["contact", 1], ["closed", 1.2], ["moved", 2], ["leaves", 2.3], ["end", 2.8]] as const) assertNear(played.second(`takes/${name}`), second, name);
    assertHeld(played, [1, 1.2, 1.6, 2, 2.3]);
    const start: IAutoMovieVector3 = played.frame("partner", "tip", 0).position;
    assertNear(distanceOf(played.frame("partner", "tip", 1.2).position, start), 0, "nobody moves before the members have closed");
    for (const second of [2, 2.15, 2.3]) assertNear(distanceOf(played.frame("partner", "tip", second, "left").position, place), 0, `the partner is there at ${second}`);
    assertNear(distanceOf(played.frame("holder", "tip", 2.8).position, BACK), 0, "the holder comes back");
  });
});
