import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../internal/test/staging/STAGE_START";
import { assertNear } from "../internal/test/staging/assertNear";
import { checkVaried } from "../internal/test/staging/checkVaried";
import { distanceOf } from "../internal/test/staging/distanceOf";
import { placeBox } from "../internal/test/staging/placeBox";
import { useStageCompiler } from "../internal/test/staging/useStageCompiler";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  AutoMovieMotionContact,
  AutoMovieMotionFrame,
} from "..";

useStageCompiler();

describe("The places and moments of an act", (): void => {
  test("a site has the name that the rig of its own body has for it", (): void => {
    const robot = { id: "r", names: { leftPalm: "gripperL" } };
    assert.deepEqual(AutoMovieMotionFrame.on("a"), { type: "body", body: "a" });
    assert.deepEqual(AutoMovieMotionFrame.on("a", "leftPalm"), { type: "body", body: "a", frame: "leftPalm" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "leftPalm"), { type: "body", body: "r", frame: "gripperL" });
    assert.deepEqual(AutoMovieMotionFrame.on(robot, "head"), { type: "body", body: "r", frame: "head" });
  });

  test("a frame stands beside another one along the axes of that one, and may be turned", (): void => {
    const floor = AutoMovieMotionFrame.on("floor", "top");
    const origin = { x: 0, y: 0, z: 0 };
    const level = { x: 0, y: 0, z: 0, w: 1 };
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, { x: 0.1, z: -0.2 }), {
      type: "offset", from: floor, by: { position: origin, rotation: level }, shift: { x: 0.1, z: -0.2 },
    });
    assert.deepEqual(AutoMovieMotionFrame.beside(floor, {}, AutoMovieMotionFrame.turned("y", 90)), {
      type: "offset", from: floor, by: { position: origin, rotation: { ...level, turns: [{ axis: "y", degrees: 90 }] } }, shift: {},
    });
  });

  test("a site that is faced keeps its place and turns half about its own +Z", (): void => {
    const palm = AutoMovieMotionFrame.on("a", "leftPalm");
    // The quaternion of 180 degrees about +Z.
    assert.deepEqual(AutoMovieMotionFrame.facing(palm), {
      type: "offset", from: palm, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
    });
  });

  test("a moment, a frame as it stood then and a hold that keeps it name the same instant", (): void => {
    const lifts = AutoMovieMotionFrame.moment("picks/lifts");
    assert.deepEqual(lifts, { type: "instant", id: "picks/lifts" });
    assert.deepEqual(AutoMovieMotionFrame.moment("picks/lifts", -0.5), { type: "instant", id: "picks/lifts", offset: -0.5 });
    const cup = AutoMovieMotionFrame.on("cup");
    assert.deepEqual(AutoMovieMotionFrame.held(cup, lifts), { type: "held", frame: cup, at: lifts });
    const kept = AutoMovieMotionFrame.kept(lifts);
    assert.deepEqual(Object.keys(kept).sort(), ["turnX", "turnY", "turnZ", "x", "y", "z"]);
    for (const direction of Object.values(kept)) assert.deepEqual(direction, { type: "kept", at: lifts });
  });

  test("the empty stance asks for nothing", (): void => {
    const { root, ...lists } = AUTO_MOVIE_MOTION_UNSTATED;
    assert.equal(root, null);
    assert.deepEqual(lists, { bearings: [], balanced: [], named: [], joints: [], free: [] });
  });

  test("frame and moment references compose into a played action that varies under a manner", (): void => {
    const padAt = (who: checkVaried.Who) => checkVaried.placed(who, { x: 0, y: 0.9, z: 0.6 });
    const zero = { type: "held" as const, value: 0 };
    const fixed = { x: zero, y: zero, z: zero, turnX: zero, turnY: zero, turnZ: zero };
    checkVaried({
      seconds: 2.4,
      gravity: 0,
      props: (["named", "beside"] as const).map((who) =>
        placeBox({ id: `${who}Pad`, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: padAt(who) }),
      ),
      body: (who) => placeBox({ id: who, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.5, at: checkVaried.placed(who, { x: 0, y: 1.25, z: 0.6 }) }),
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "contact"),
        hold: checkVaried.span(0.3, "contact", "end"),
      },
      act: (who, { arrives, hold }) => {
        const actId: string = checkVaried.actOf(who);
        const start = AutoMovieMotionFrame.moment(STAGE_START.id);
        const pad = AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(`${who}Pad`), start);
        const target = AutoMovieMotionFrame.beside(pad, { y: 0.05 }, AutoMovieMotionFrame.turned("y", 90));
        const reached = AutoMovieMotionFrame.moment(`${actId}/end`);
        return [
          AutoMovieMotionContact.hold({
            id: actId,
            from: start,
            a: AutoMovieMotionFrame.facing(target),
            b: AutoMovieMotionFrame.on(who, "top"),
            hold: fixed,
            arrives,
            lasts: AutoMovieMotionFrame.moment(`${actId}/contact`, hold),
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          }),
          AutoMovieMotionContact.rest({
            id: `${who} rests`,
            from: reached,
            a: target,
            b: AutoMovieMotionFrame.on(who, "top"),
            hold: AutoMovieMotionFrame.kept(reached),
            lasts: AutoMovieMotionFrame.moment(`${actId}/end`, 0.2),
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          }),
        ];
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const end: number = checkVaried.secondOf(played, who, "end");
        const restEnd: number = played.second(`${who} rests/end`);
        const expected = { ...padAt(who), y: padAt(who).y + 0.05 };
        assertNear(restEnd - end, 0.2, `${who} outside-of rest stays 0.2 s`, 0.002);
        assertNear(distanceOf(played.frame(who, "top", contact).position, expected), 0, `${who} reaches pad`, 0.002);
        assertNear(distanceOf(played.frame(who, "top", end + 0.1).position, expected), 0, `${who} stays held on pad`, 0.002);
        // `facing` opposes +Y (half-turn about +Z) after `turned("y", 90)`: top +Y points -Y and top +Z points ±X.
        const { x, y, z, w } = played.frame(who, "top", contact).rotation;
        const topUpY = 1 - 2 * (x * x + z * z);
        const topAheadX = 2 * (x * z + w * y);
        assertNear(topUpY, -1, `${who} facing opposes +Y`, 0.02);
        assertNear(Math.abs(topAheadX), 1, `${who} turned 90 deg about +Y`, 0.02);
      },
    });
  });
});
