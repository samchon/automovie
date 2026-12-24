import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanTerrain as Terrain } from "./AutoMovieMotionHumanTerrain";

const TO = { type: "world", transform: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
const STAIRS = {
  count: 4, direction: "up", on: "stairs", steps: { period: 0.8, swing: 0.6, settle: 0.4, clearance: 0.03, edge: 0.02 },
} as const;

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();
const tread = (n: number) => ({ type: "site", entity: "stairs", site: `step${n}` }) as const;

test("the stride over a hazard has the take-off sole before it and the landing sole beyond it", () => {
  const play = Terrain.avoidPuddleOrDebris({ ...Terrain.LEAP_OVER, hazard: "puddle", to: TO, span: 0.6 });
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  const along = base.props.steps.map(({ side, leave, time, target }) => {
    assert.ok(target.type === "proportional");
    assert.deepEqual(target.of, { type: "root", entity: "puddle" });
    assert.equal(target.toward, TO);
    return [side, leave, time, target.z?.metres, target.z?.shares?.footLength] as const;
  });
  assert.deepEqual(along.map(([side, leave, time]) => [side, leave, time]), [
    ["right", "start", "adjusted"], ["left", "adjusted", "planted"], ["right", "planted", "crossed"],
    ["left", "crossed", "followed"], ["right", "followed", "arrived"],
  ]);
  assert.deepEqual(along.map((row) => row[3]), [-0.35, -0.35, 0.35, 0.35, 0.35]);
  assert.deepEqual(along.map((row) => row[4]), [-0.5, -0.5, 0.5, 0.5, 0.5]);
  const look = operations(play).find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.deepEqual([look.props.start, look.props.end], ["start", "planted"]);
});

test("a sidestep goes round the asked side and glances at the hazard first", () => {
  for (const [strategy, sign] of [["sidestepLeft", 1], ["sidestepRight", -1]] as const) {
    const play = Terrain.avoidPuddleOrDebris({ strategy, hazard: "puddle", gap: 0.1, width: 0.8, route: { target: TO }, carriage: Terrain.SIDESTEP });
    const travel = play.binding?.operands?.route;
    assert.ok(travel?.type === "travel");
    const via = travel.props.via?.[0];
    assert.ok(via?.type === "proportional");
    assert.equal(via.x?.metres, sign * 0.5);
    const look = operations(play).find((part) => part.type === "lookAt");
    assert.ok(look?.type === "lookAt");
    assert.deepEqual(look.props.target, { type: "root", entity: "puddle" });
    assert.equal(look.props.start, "glance");
  }
});

test("a hand on the rail belongs to the climb and a box is held by both hands", () => {
  const rail = { hand: "left", point: "leftRail" } as const;
  const held = Terrain.stairsWithHandrailOrLoad({ stairs: STAIRS, coupling: { kind: "handrail", rail, carriage: Terrain.STAIR_BEARINGS.handrail } });
  const climb = held.binding?.operands?.route;
  assert.ok(climb?.type === "stepClimb");
  assert.deepEqual(climb.props.rail, rail);
  assert.equal(operations(held).some((part) => part.type === "reachArm"), false);

  const carried = Terrain.stairsWithHandrailOrLoad({
    stairs: STAIRS,
    coupling: {
      kind: "carriedBox", performer: "a", prop: "box", leftSite: "leftHandle", rightSite: "rightHandle", at: Terrain.BOX_PLACE,
      carriage: Terrain.STAIR_BEARINGS.boxUp,
    },
  });
  const moved = operations(carried).find((part) => part.type === "moveHeld");
  assert.ok(moved?.type === "moveHeld");
  assert.equal(moved.props.support?.site, "leftHandle");
  assert.deepEqual(moved.props.path.map(({ time }) => time), ["start", "carried", "end"]);
  const base = carried.binding?.operands?.route;
  assert.ok(base?.type === "stepClimb");
  assert.equal(base.props.rail, undefined);
});

test("the hand without the phone may slide along the rail", () => {
  const rail = { hand: "left", point: "leftRail" } as const;
  const play = Terrain.stairsWithHandrailOrLoad({
    stairs: STAIRS,
    coupling: {
      kind: "holdingPhone", prop: "phone", side: "right", at: Terrain.PHONE_PLACE, carriage: Terrain.STAIR_BEARINGS.phone,
      looks: Terrain.STAIR_LOOKS, tread: tread(3), rail,
    },
  });
  const climb = play.binding?.operands?.route;
  assert.ok(climb?.type === "stepClimb");
  assert.deepEqual(climb.props.rail, rail);
  assert.deepEqual(operations(play).flatMap((part) => part.type === "reachArm" ? [part.props.side] : []), ["right"]);
});

test("the looks on the stairs go to the screen and to the treads and never overlap", () => {
  const play = Terrain.stairsWithHandrailOrLoad({
    stairs: STAIRS,
    coupling: {
      kind: "holdingPhone", prop: "phone", side: "right", at: Terrain.PHONE_PLACE, carriage: Terrain.STAIR_BEARINGS.phone,
      looks: [...Terrain.STAIR_LOOKS, { ...Terrain.STAIR_LOOKS[1], name: "checkOn", tread: tread(4) }], tread: tread(3),
    },
  });
  const looks = operations(play).flatMap((part) => part.type === "lookAt" ? [part.props] : []);
  assert.deepEqual(looks.map(({ start, end }) => [start, end]), [
    ["read", "readLeave"], ["check", "checkLeave"], ["readOn", "readOnLeave"], ["checkOn", "checkOnLeave"],
  ]);
  const screen = { type: "site", entity: "phone", site: "screen" };
  assert.deepEqual(looks.map(({ target }) => target), [screen, tread(3), screen, tread(4)]);
});
