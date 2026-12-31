import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertOutlastingBearing } from "../../../internal/test/staging/assertOutlastingBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeJawedReacher } from "../../../internal/test/staging/placeJawedReacher";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSelectiveSetDown } from "./AutoMovieMotionSelectiveSetDown";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.6 } });
const cube = (id: string, x: number) => placeBox({ id, half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { x, y: 0.63, z: 0.6 } });
const onTable = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
const takes = (id: string, x: number, carried: IAutoMovieVector3) => ({
  support: { a: onTable(x), b: onPart(id, "bottom"), clear: 0.04 }, grip: { a: onPart("arm", "tip"), b: onPart(id, "top"), hold: OPEN },
  arrives: 0.8, loads: 0.1, closes: null, stance: UNSTATED, carry: { end: onPart(id, "middle"), target: worldAt(carried), arrives: 0.7, stance: UNSTATED },
});

function playSort(props: Parameters<typeof drawActs>[0]) {
  const { played, errors } = drawActs(props);
  const cuts = [0.8, 1.6, 2.4, 2.5, 3.3, 4, 4.1, 4.9, 5, 5.2, 5.5];
  const positions = cuts.map((time) => [time, ...(["left", "right"] as const).map((side) => {
    const at = played.reader.read({ second: time, side });
    const put = played.pose("put", at);
    return [
      played.pose("palm", at)("tip").position, played.pose("kept", at)("bottom").position,
      played.pose("arm", at)("tip").position, put("top").position, put(null).position,
    ];
  })]);
  const detail = JSON.stringify({
    positions, errors: errors.map(({ reason, path }) => [path, reason]),
    spans: played.motion.bodies.filter(({ id }) => id === "kept" || id === "put")
      .map(({ id, placements }) => [id, ...placements.map(({ interval, place }) => [interval, [...played.motion.curves[place]!.times]])]),
  });
  assert.deepEqual(errors, [], detail);
  return { played, detail };
}

describe("One holder that keeps one thing and puts another one down", (): void => {
  test("the first thing is stowed and stays, and only the second one lies on its mark", (): void => {
    const { played, detail } = playSort({
      // The second post is the part of the holder in which the first thing is stowed.
      seconds: 5.5, bodies: [placeReacher({ id: "arm", length: 0.45, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "palm", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }), table, cube("kept", 0.15), cube("put", -0.15)],
      statements: [
        // The second thing lies on the table until the act turns to it.
        AutoMovieMotionContact.rest({ id: "waits", from: STAGE_START, a: onTable(-0.15), b: onPart("put", "bottom"), lasts: { type: "instant", id: "sorts/stowed" }, stance: UNSTATED }),
        AutoMovieMotionSelectiveSetDown.stage({
        id: "sorts", from: STAGE_START, takes: takes("kept", 0.15, { x: 0.1, y: 0.85, z: 0.6 }), selects: takes("put", -0.15, { x: -0.1, y: 0.85, z: 0.6 }),
        stowed: 0.8, stows: { to: { a: onPart("palm", "tip"), b: onPart("kept", "bottom"), hold: OPEN }, overlap: 0.1, holds: null, closes: null, stance: UNSTATED },
        sets: { place: { a: onTable(0), b: onPart("put", "bottom"), clear: 0.04 }, arrives: 0.8, releases: 0.1, opens: null, returns: null, stays: null, stance: UNSTATED },
        }),
      ],
    });
    const seconds: readonly (readonly [string, number])[] = [["retained", 0.8], ["stowed", 2.5], ["selected", 3.3], ["settled", 4.9], ["leaves", 5], ["end", 5]];
    for (const [name, second] of seconds) assertNear(played.second(`sorts/${name}`), second, name);
    for (const second of [2.4, 3.3, 4.9, 5.5]) assertNear(distanceOf(played.frame("palm", "tip", second).position, played.frame("kept", "bottom", second).position), 0, `the first one is kept at ${second}, ${detail}`);
    for (const second of [3.3, 4, 4.9]) assertNear(distanceOf(played.frame("arm", "tip", second).position, played.frame("put", "top", second).position), 0, `the second one is held at ${second}, ${detail}`);
    for (const second of [4.9, 5.5]) assertNear(distanceOf(played.frame("put", null, second).position, { x: 0, y: 0.63, z: 0.6 }), 0, `it lies at ${second}, ${detail}`);
    for (const [body, part] of [["arm", "tip"], ["palm", "tip"], ["kept", "top"], ["put", "top"]] as const)
      assertJoined(played, body, [null, part], ["sorts/retained", "sorts/stowed", "sorts/selected", "sorts/settled", "sorts/leaves"]);
  });

  test("a drawn end calls off every part of the act at one moment", (): void => {
    const until = { ...STAGE_START, offset: drawnAbout(1.5) };
    const opening = [{ coordinate: { body: "arm", of: "jaw" }, value: 0.1 }] as const;
    const act = AutoMovieMotionSelectiveSetDown.stage({
      id: "sorts", from: STAGE_START, until, takes: takes("kept", 0.15, { x: 0.1, y: 0.85, z: 0.6 }), stowed: 0.8,
      stows: { to: { a: onPart("palm", "tip"), b: onPart("kept", "bottom") }, overlap: 0.1, holds: null, closes: null, stance: UNSTATED },
      selects: {
        ...takes("put", -0.15, { x: -0.1, y: 0.85, z: 0.6 }),
        closes: { on: { bodies: ["put"] }, depth: 0, opens: opening, parts: null, members: [{ solid: { body: "arm", part: "jaw" }, by: [{ body: "arm", of: "jaw" }], later: 0, spread: 0.001 }] },
      },
      sets: { place: { a: onTable(0), b: onPart("put", "bottom"), clear: 0.04 }, arrives: 0.8, releases: 0.1, opens: { bends: opening, arrives: 0.1 }, returns: null, stays: null, stance: UNSTATED },
    });
    const name = "@SelectiveSetDown/cut.offset";
    assert.deepEqual(sharedDraws(act), new Map([[1.5, name]]));
    for (const part of ["takes", "stows", "selects", "closes", "sets"])
      assert.deepEqual(findStatement(act, `${part}/way`, "group").until, { ...STAGE_START, offset: { type: "shared", id: name, number: until.offset } }, part);
  });

  test.each(["holds", "opens", "parts", "cut"] as const)("a jaw of the holder closes on each thing, and what keeps the first one lets it go in the end, %s", (mode): void => {
    const returns = mode !== "holds";
    const opening = [{ coordinate: { body: "arm", of: "jaw" }, value: 0.1 }] as const;
    const back = { x: -0.2, y: 0.85, z: 0.5 };
    const stance = { ...UNSTATED, bearings: [{ type: "stays" as const, end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] };
    const closesOn = (id: string) => ({
      on: { bodies: [id] as const }, depth: 0, opens: opening,
      parts: mode === "parts" && id === "put" ? { bends: opening, begins: 0.1, solid: 0 } : null,
      members: [{ solid: { body: "arm", part: "jaw" }, by: [{ body: "arm", of: "jaw" }] as const, later: 0, spread: 0.001 }] as const,
    });
    // The jaw reaches 0.08 m below the tip there, so the things are 0.1 m high. It opens to the side of X, so they stand
    // one behind the other: the open jaw passes beside both of them.
    const block = (id: string, z: number) => placeBox({ id, half: { x: 0.03, y: 0.05, z: 0.03 }, mass: 0.1, at: { x: 0, y: 0.65, z } });
    const lies = (x: number, z: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: z - 0.6 }, rotation: turnedBy("y", 0) } });
    const takesAt = (id: string, z: number, carried: IAutoMovieVector3) => ({
      ...takes(id, 0, carried), support: { a: lies(0, z), b: onPart(id, "bottom"), clear: 0.04 }, closes: closesOn(id), stance,
    });
    // The face of the thing towards the palm, 0.04 m before it.
    const side = { type: "offset" as const, from: onPart("kept", "middle"), by: { position: { x: 0, y: 0, z: 0.07 }, rotation: turnedBy("y", 0) } };
    // A closed jaw lets the thing turn no more, or it would swing into the bar that holds it.
    const asTaken = { type: "kept" as const, at: { type: "instant" as const, id: "sorts/stowed", offset: -0.1 } };
    const { played, detail } = playSort({
      seconds: 5.5, gravity: 0,
      bodies: [
        placeJawedReacher({ id: "arm", length: mode === "cut" ? 0.48 : 0.45, at: { x: 0, y: 0, z: 0 }, values: { lift: 60 } }), placeJawedReacher({ id: "palm", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }),
        table, block("kept", 0.7), block("put", 0.5),
      ],
      statements: [
        ...(mode === "cut" ? [{ type: "instant", id: "cut", at: { type: "second", second: 5.2 } } as const] : []),
        AutoMovieMotionContact.rest({ id: "waits", from: STAGE_START, a: lies(0, 0.5), b: onPart("put", "bottom"), lasts: { type: "instant", id: "sorts/stowed" }, stance: UNSTATED }),
        AutoMovieMotionSelectiveSetDown.stage({
          id: "sorts", from: STAGE_START,
          ...(mode === "cut" ? { until: { type: "instant", id: "cut" } as const } : {}),
          takes: takesAt("kept", 0.7, { x: 0, y: 0.85, z: 0.6 }),
          selects: takesAt("put", 0.5, { x: -0.2, y: 0.85, z: 0.5 }),
          stowed: 0.8,
          stows: {
            to: { a: onPart("palm", "tip"), b: side, hold: { turnX: asTaken, turnY: asTaken, turnZ: asTaken } }, overlap: 0.1, holds: 2.5,
            closes: { bends: [{ coordinate: { body: "palm", of: "jaw" }, value: 0.05 }], arrives: 0.15 },
            stance,
          },
          sets: { place: { a: lies(-0.2, 0.5), b: onPart("put", "bottom"), clear: 0.04 }, arrives: 0.8, releases: 0.1,
            opens: returns && mode !== "parts" ? { bends: opening, arrives: 0.1 } : null,
            returns: returns ? { end: onPart("arm", "tip"), target: worldAt(back), arrives: 0.4, stance } : null,
            stays: returns ? 0.45 : null, stance,
          },
        }),
      ],
    });
    assertNear(played.second("sorts/end"), returns ? 5.4 : 5, "end");
    if (returns) {
      if (mode === "parts") assertNear(played.second("sorts/selects/way/closes/end"), 5, "own parting finishes at release");
      else assertNear(played.second("sorts/closes/end"), 4.9, "the jaw can open when support begins");
      assertNear(played.second("sorts/selects/way/takes/end"), 5, "the grip lasts through the release");
      assertNear(played.value("arm", "jaw", 5), 0.1, "jaw opens before retreat");
      if (mode === "cut") {
        assertMovingCut(played, "arm", "tip", 5.2);
        assertOutlastingBearing(played, "sorts/sets", "arm", 0);
        assert.ok(distanceOf(played.frame("arm", "tip", 5.4).position, back) > 0.001, "retreat was interrupted");
      } else {
        assertNear(distanceOf(played.frame("arm", "tip", 5.4).position, back), 0, "free hand returns");
        assertNear(played.second("sorts/sets/way/places/end"), 5.45, "table holds beyond the return");
      }
    }
    for (const side of ["left", "right"] as const) {
      const second = played.second("sorts/leaves");
      const put = played.reader.read({ second, side, rates: true }).bodies[4];
      assert.ok(put?.type === "present" && put.velocities);
      for (const [axis, speed] of put.velocities.entries())
        assertNear(speed, 0, `set-down at rest from the ${side}, axis ${axis}`, axis < 3 ? 0.001 : 0.5);
    }
    assertNear(distanceOf(played.frame("put", null, 5.2).position, { x: -0.2, y: 0.65, z: 0.5 }), 0, `it lies on its mark, ${detail}`);
    for (const second of [2.6, 4.5]) assertNear(distanceOf(played.frame("palm", "tip", second).position, played.frame("kept", "middle", second).position), 0.07, `the first one is kept at ${second}, ${detail}`);
    assertNear(played.value("palm", "jaw", 4.5), 0.05, "the jaw of the palm is closed");
    // Half a thing is 0.03 m, and 0.043 m across its corners.
    for (const [id, second] of [["first", 1.6], ["second", 4]] as const) {
      const value: number = played.value("arm", "jaw", second);
      assert.ok(value >= 0.029 && value <= 0.044, `the jaw stands ${value} m from the middle of the ${id} one`);
    }
  });
});
