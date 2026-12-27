import type { IAutoMovieDirections, IAutoMovieFrameBody, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";

useStageCompiler();

/** Two machines whose roots stay, and where a load goes from the hook of the first to that of the second. */
const HOOKS: readonly IAutoMovieStagingBody[] = [
  placeExcavator({ id: "one", at: ORIGIN, start: [6, 2.5, -40] }),
  placeExcavator({ id: "other", at: { x: 0, y: 0, z: 14 }, facing: 180, start: [5.5, 3, -40] }),
];
const [GIVER, RECEIVER]: readonly [IAutoMovieFrameBody, IAutoMovieFrameBody] = [onPart("one", "hook"), onPart("other", "hook")];
const PLACE: IAutoMovieVector3 = { x: 0, y: 3, z: 7 };

/**
 * Half of the edge of the load, the seconds until the receiver has it, and those of the whole. The bucket of the
 * giver turns by 60 degrees at no more than 11.5 deg/s2, which an eased pace does in 6.18 s.
 */
const [HALF, ARRIVES, SECONDS] = [0.3, 6.5, 8] as const;

/** Hand a load from hook to hook, with this hold of the receiver. */
function pass(hold?: IAutoMovieDirections, fixed: boolean = false, seconds: number = SECONDS): ReturnType<typeof drawActs> {
  const thing: IAutoMovieStagingBody = {
    ...placeBox({ id: "load", half: { x: HALF, y: HALF, z: HALF }, mass: 0.3, at: ORIGIN }),
    // Its top lies on the site of the giver, face to face.
    start: { in: GIVER, place: { position: { x: 0, y: HALF, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } },
  };
  return drawActs({
    seconds, bodies: [...HOOKS, thing],
    statements: [AutoMovieMotionContact.handOver({
      id: "pass", from: STAGE_START, arrives: fixed ? { ...STAGE_START, offset: ARRIVES } : ARRIVES, overlap: 0.2, lasts: null, stance: UNSTATED,
      giver: { a: GIVER, b: { type: "offset", from: onPart("load", "top"), by: { position: ORIGIN, rotation: { x: 0, y: 0, z: 1, w: 0 } } } },
      receiver: { a: RECEIVER, b: onPart("load", "bottom"), ...(hold === undefined ? {} : { hold }) },
      place: { frame: onPart("load", "middle"), target: worldAt(PLACE) },
    })],
  });
}

test.each([["preferred", 5], ["fixed", 1], ["fixed", 5], ["preferred", SECONDS - ARRIVES]] as const)(
  "a load goes from hook to hook without a gap on a %s clock with %d seconds remaining", (clock, after): void => {
  const kept = { type: "kept", at: { type: "instant", id: "pass/contact" } } as const;
  const { played, errors } = pass({ turnX: kept, turnY: kept, turnZ: kept }, clock === "fixed", ARRIVES + after);
  assert.deepEqual(errors.map(({ reason }) => reason), []);
  const [contact, parts] = [played.second("pass/contact"), played.second("pass/parts")];
  assertNear(contact, ARRIVES, "the receiver has it");
  assertNear(parts, ARRIVES + 0.2, "the giver lets go");
  assertNear(distanceOf(played.frame("load", "middle", contact).position, PLACE), 0, "place");
  const gap = (hook: IAutoMovieFrameBody, face: string, second: number, side: "left" | "right"): number =>
    distanceOf(played.frame(hook.body, hook.frame!, second, side).position, played.frame("load", face, second, side).position);
  // The giver has it from the begin on and the receiver to the end.
  for (const [second, side] of [[0, "right"], [2, "left"]] as const)
    assertNear(gap(GIVER, "top", second, side), 0, `giver at ${second}`);
  assertNear(gap(RECEIVER, "bottom", ARRIVES + after, "left"), 0, "receiver at the end");
  for (const second of [contact, parts])
    for (const edge of ["left", "right"] as const) {
      assertNear(gap(GIVER, "top", second, edge), 0, `giver at ${second} on the ${edge}`);
      assertNear(gap(RECEIVER, "bottom", second, edge), 0, `receiver at ${second} on the ${edge}`);
    }
  // The load is at one place on both sides of each change.
  for (const second of [contact, parts])
    assertNear(distanceOf(played.frame("load", null, second, "left").position, played.frame("load", null, second).position), 0, `change at ${second}`);
});

test.each([["preferred", SECONDS], ["preferred", ARRIVES + 5], ["fixed", ARRIVES + 5]] as const)("two hooks that cannot come to one attitude are told on a %s clock ending at %d s", (clock, end): void => {
  // A hold that is not stated keeps all six directions, so both hooks need one heading. The machines face each
  // other, so one of them would have to reach the load from 6 m behind itself.
  const reasons: readonly string[] = pass(undefined, clock === "fixed", end).errors.map(({ reason }) => reason);
  for (const name of ["given", "taken"])
    assert.ok(reasons.some((reason) => reason.startsWith(`The relation pass/way/${name} is missed by`)), JSON.stringify(reasons));
});
