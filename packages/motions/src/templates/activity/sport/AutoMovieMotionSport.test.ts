import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSport } from "./AutoMovieMotionSport";

const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

describe("A thing that is hit", (): void => {
  test("a drawn end calls off the swing and the flight at one moment, and the steps and the grip go on", (): void => {
    const act = AutoMovieMotionSport.implementHit({
      id: "hits", from: STAGE_START, until: { ...STAGE_START, offset: drawnAbout(0.7) },
      end: onPart("bat", "middle"), target: onPart("ball", "middle"), speed: null, windup: { type: "place", turn: { x: 0, y: 0, z: -0.2 } },
      between: { a: { bodies: ["bat"] }, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3,
      grips: [{ a: onPart("arm", "tip"), b: onPart("bat", "middle") }], holds: null, struck: onPart("ball", "middle"),
      leaves: { type: "place", target: worldAt({ x: 0, y: 0.3, z: 1.2 }), arrives: 0.3 },
      goes: { beats: [{ name: "stride", arrives: 0.5, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] },
      raises: [], ...STANDS, returns: [],
    });
    assert.deepEqual(sharedDraws(act), new Map([[0.7, "@Sport/cut.offset"]]));
    const end = findStatement(act, "way", "group").until;
    assert.ok(end !== undefined);
    for (const part of ["hits/way", "hits/hits/way"]) assert.deepEqual(findStatement(act, part, "group").until, end, part);
    assert.equal(findStatement(act, "goes/way", "group").until, undefined);
    assert.equal(findStatement(act, "hits/hits/grip0", "relation").during.to, null);
  });
});
