import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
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
  const positions = cuts.map((time) => [time, ...(["left", "right"] as const).map((side) =>
    [played.frame("palm", "tip", time, side).position, played.frame("kept", "bottom", time, side).position,
      played.frame("arm", "tip", time, side).position, played.frame("put", "top", time, side).position,
      played.frame("put", null, time, side).position])]);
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
  });

  test("stage covers stated stances, closing members, and finite stows holds", (): void => {
    const closeFinger = (finger: string, target: string) => ({
      on: { bodies: [target] }, depth: 0, opens: [{ coordinate: { body: finger, of: "bend" }, value: -50 }] as const,
      members: [{ solid: { body: finger, part: "far" }, by: [{ body: finger, of: "bend" }] as const, later: 0, spread: 0.5 }] as const,
      parts: null,
    });
    const stance = { ...UNSTATED, bearings: [{ type: "stays" as const, end: onPart("arm"), on: worldAt({ x: 0, y: 0, z: 0 }) }] };
    const member = placeReacher({ id: "member", length: 0.3, at: { x: 2.5, y: 0, z: 0 } });
    const fingerKept = placeReacher({ id: "fingerKept", length: 0.4, at: { x: 0.75, y: 0.04, z: 0.6 }, facing: -90, values: { lift: 40, bend: -50 } });
    const fingerPut = placeReacher({ id: "fingerPut", length: 0.4, at: { x: -0.75, y: 0.04, z: 0.6 }, facing: 90, values: { lift: 40, bend: -50 } });
    const keptClear = { type: "offset" as const, from: onPart("kept", "bottom"), by: { position: { x: 0, y: 0.04, z: 0 }, rotation: turnedBy("y", 0) } };
    const { played, detail } = playSort({
      seconds: 5.5, gravity: 0,
      bodies: [placeReacher({ id: "arm", length: 0.45, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "palm", length: 0.45, at: { x: 0, y: 0, z: 1.2 }, facing: 180 }), table, cube("kept", 0.15), cube("put", -0.15), member, fingerKept, fingerPut],
      statements: [
        AutoMovieMotionContact.rest({ id: "waits", from: STAGE_START, a: onTable(-0.15), b: onPart("put", "bottom"), lasts: { type: "instant", id: "sorts/stowed" }, stance: UNSTATED }),
        AutoMovieMotionSelectiveSetDown.stage({
          id: "sorts", from: STAGE_START,
          takes: { ...takes("kept", 0.15, { x: 0.1, y: 0.85, z: 0.6 }), closes: closeFinger("fingerKept", "kept"), stance },
          selects: { ...takes("put", -0.15, { x: -0.1, y: 0.85, z: 0.6 }), closes: closeFinger("fingerPut", "put"), stance },
          stowed: 0.8,
          stows: {
            to: { a: onPart("palm", "tip"), b: keptClear, hold: OPEN }, overlap: 0.1, holds: 2.5,
            closes: { bends: [{ coordinate: { body: "member", of: "bend" }, value: -45 }], arrives: 0.15 },
            stance,
          },
          sets: { place: { a: onTable(0), b: onPart("put", "bottom"), clear: 0.04 }, arrives: 0.8, releases: 0.1, opens: null, returns: null, stays: null, stance },
        }),
      ],
    });
    assertNear(played.second("sorts/end"), 5, "end");
    assertNear(distanceOf(played.frame("put", null, 5.2).position, { x: 0, y: 0.63, z: 0.6 }), 0, `put set down with stances and closes, ${detail}`);
    assertNear(distanceOf(played.frame("palm", "tip", 4.5).position, played.frame("kept", "bottom", 4.5).position), 0.04, `kept held during finite holds, ${detail}`);
  });
});
