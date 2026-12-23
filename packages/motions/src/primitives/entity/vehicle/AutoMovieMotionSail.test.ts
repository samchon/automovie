import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSail } from "./AutoMovieMotionSail";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { readRig } from "../../../internal/test/motions/readRig";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

/** On a beam reach a hull makes way along its heading and drifts to leeward. */
const BOATS = [
  ["dinghy", {
    hull: { mass: 150, length: 3.8, beam: 1.4, wetted: 3, metacentre: 0.8, keel: 0.25, depth: 0.5, vanishing: 90 },
    sails: [{ area: 6, height: 2 }],
  }],
  ["keelboat", {
    hull: { mass: 900, length: 7, beam: 2.4, wetted: 10, metacentre: 1, keel: 1.4, depth: 1.2, vanishing: 120 },
    sails: [{ area: 14, height: 4 }, { area: 8, height: 3 }],
  }],
] as const;

test.each(BOATS)("a %s on a beam reach sails ahead, faster in more wind, and makes leeway downwind", (_name, boat): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Sail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const sail = (wind: number) => playMovementRig(
    AutoMovieMotionSail.steady({
      model: model.reference,
      start: 0,
      end: 10,
      ...boat,
      // Blowing toward +X while the boat heads +Z.
      wind: { x: wind, y: 0, z: 0 },
      heading: 0,
    }),
    model,
  );
  const plan = sail(5);
  assert.ok(readRig.near(readRig.yaw(plan, 7), 0, 1e-6), "it leaves its heading");
  assert.ok(sail(3).pose(10).root.position.z < plan.pose(10).root.position.z, "less wind drives it as far");
  const from: IAutoMovieVector3 = plan.pose(5).root.position;
  const to: IAutoMovieVector3 = plan.pose(10).root.position;
  assert.ok(to.z - from.z > 1, `it makes ${to.z - from.z} m ahead in 5 s`);
  assert.ok(to.x - from.x >= 0, "it drifts to windward");
  assert.ok(to.x - from.x < to.z - from.z, "it drifts more than it sails");
});

const HULL = {
  mass: 150,
  length: 3.8,
  beam: 1.4,
  wetted: 3,
  metacentre: 0.8,
  keel: 0.25,
  depth: 0.5,
  vanishing: 90,
};

/** The turn crosses heading 180, which is into the wind for a tack and before it for a jibe. */
test.each([["tack", 4], ["jibe", -4]] as const)("a %s brings the hull around the short way to the authored heading", (_turn, wind): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Sail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const plan = playMovementRig(
    AutoMovieMotionSail.turn({
      model: model.reference,
      start: 0,
      end: 6,
      hull: HULL,
      sails: [{ area: 6, height: 2 }],
      wind: { x: 0, y: 0, z: wind },
      heading: 135,
      turn: { heading: 225, start: 1, rate: 30, acceleration: 45 },
    }),
    model,
  );
  // Cosine cannot tell 135 from 225 degrees, so the heading itself is read.
  const heading = (time: number): number => (readRig.yaw(plan, time) + 360) % 360;
  assert.ok(readRig.near(heading(1), 135, 0.1), `it starts at ${heading(1)}`);
  assert.ok(readRig.near(heading(6), 225, 0.1), `it ends at ${heading(6)}`);
  const headings: number[] = readRig.times(1, 6, 101).map(heading);
  headings.slice(1).forEach((now, i): void => {
    assert.ok(now >= headings[i]! - 1e-6, "it turns back");
    assert.ok(now - headings[i]! <= 30 * 0.05 + 1e-6, "it turns faster than its rate");
  });
});

/** A planing hull runs ahead on its plane and rises onto its trim. */
test("a planing hull advances at its authored speed and rises onto the plane", (): void => {
  const model: IMovementModel = movementModel(movementRig.entity("Sail", [
    movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
  ]));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSail.plane({
      model: model.reference,
      start: 0,
      end: 3,
      mass: 146,
      beam: 1.4,
      deadrise: 12,
      draft: 0.2,
      centre: 1.65,
      speed: 4.8,
    }),
    model,
  );
  assert.ok(Math.abs(plan.pose(3).root.position.z - plan.pose(0).root.position.z - 4.8 * 3) <= 0.005);
  assert.ok(plan.pose(3).root.position.y > 0);
});

/** A wake rises behind a hull and fades ahead of it. */
test("the bow crest and aft trough travel at hull speed", (): void => {
  const moved = playMovement(
    AutoMovieMotionSail.prepareWake({ speed: 4.8, length: 3.8, height: 0.08 }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.surface !== undefined);
  const at = moved.value.surface.at(0);
  // The origin is midships. Forward is +Z, so z = -1 is aft.
  const bow = 3.8 / 2;
  assert.ok(at(0, bow).height > at(0, 20).height);
  assert.ok(at(0, -1).height < 0);
  // The same far-field bound as Physics sailPrepareWake.test.ts.
  assert.ok(Math.abs(at(0, 20).height) < 1e-9);
  const later = moved.value.surface.at(1);
  assert.ok(later(0, bow + 4.8).height > later(0, 20 + 4.8).height);
  assert.ok(later(0, -1 + 4.8).height < 0);
});

const SAILBOAT = (): IMovementModel => movementModel(movementRig.entity("Sail", [
  movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
]));

/** The wind heels a boat to leeward on either side, and a boat it would roll over is refused. */
test("steady heels to leeward on either side and refuses a wind past the hull's stability", (): void => {
  const model: IMovementModel = SAILBOAT();
  const sail = (wind: number, heading: number, vanishing: number = 90) => AutoMovieMotionSail.steady({
    model: model.reference, start: 2, end: 6, hull: { ...HULL, vanishing }, sails: [{ area: 6, height: 2 }], wind: { x: wind, y: 0, z: 0 }, heading,
  });
  for (const [wind, heading] of [[5, 0], [-5, 0], [5, 180]] as const) {
    const plan = playMovementRig(sail(wind, heading), model);
    const mast: IAutoMovieVector3 = readRig.axis(plan, { x: 0, y: 1, z: 0 }, 5);
    assert.ok(mast.x * wind > 0.01, `the mast leans to windward: ${mast.x} in a wind of ${wind} m/s`);
    const way: number = plan.pose(6).root.position.z - plan.pose(2).root.position.z;
    assert.ok(way * (heading === 0 ? 1 : -1) > 1, `it goes ${way} m`);
  }
  assert.equal(playMovement(sail(5, 0, 0.1), model).success, false);
});

/** Another boat turns the other way by its own rate, and none turns in no time. */
test("turn goes round to either hand and refuses to finish after its end", (): void => {
  const model: IMovementModel = SAILBOAT();
  const turn = (rate: number, from: number, to: number) => AutoMovieMotionSail.turn({
    model: model.reference, start: 0, end: 12, hull: { ...HULL, mass: 400, metacentre: 1 }, sails: [{ area: 9, height: 2.5 }],
    wind: { x: 0, y: 0, z: 3 }, heading: from, turn: { heading: to, start: 2, rate, acceleration: 20 },
  });
  const plan = playMovementRig(turn(12, 230, 130), model);
  const heading = (time: number): number => (readRig.yaw(plan, time) + 360) % 360;
  assert.ok(readRig.near(heading(2), 230, 0.1) && readRig.near(heading(12), 130, 0.1), `${heading(2)}, then ${heading(12)}`);
  for (const time of readRig.times(2, 11.9, 60)) {
    const turned: number = heading(time) - heading(time + 0.1);
    assert.ok(turned >= -1e-6 && turned <= 1.2 + 1e-6, `it turns ${turned * 10} degrees a second at ${time} s`);
  }
  assert.equal(playMovement(turn(5, 230, 130), model).success, false);
});

/** The faster hull lies flatter and higher, and one too slow to plane is refused. */
test("plane lifts a hull by its own speed and refuses one too slow to plane", (): void => {
  const model: IMovementModel = SAILBOAT();
  const plane = (speed: number) => AutoMovieMotionSail.plane({
    model: model.reference, start: 1, end: 4, mass: 700, beam: 1.9, deadrise: 15, draft: 0.35, centre: 2.1, speed,
  });
  const [slow, fast] = [8, 14].map((speed) => {
    const plan = playMovementRig(plane(speed), model);
    assert.ok(Math.abs(plan.pose(4).root.position.z - plan.pose(1).root.position.z - 3 * speed) <= 0.005);
    assert.ok(readRig.axis(plan, { x: 0, y: 0, z: 1 }, 3).y > 0.01, "the bow does not rise");
    return plan.pose(3).root.position.y;
  });
  assert.ok(fast! > slow!, `${slow} and ${fast} m`);
  assert.equal(playMovement(plane(0.5), model).success, false);
});

/** A higher wake keeps its shape at any speed, and none lies behind a hull of no length. */
test("a wake is as high as stated, goes at its own speed and refuses a hull of no length", (): void => {
  const wake = (speed: number, length: number, height: number) => playMovement(AutoMovieMotionSail.prepareWake({ speed, length, height }));
  const crest = (speed: number, height: number, time: number): number => {
    const moved = wake(speed, 6, height);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return moved.value.surface!.at(time)(0, 3 + speed * time).height;
  };
  assert.ok(crest(3, 0.1, 0) > 0 && Math.abs(crest(3, 0.2, 0) / crest(3, 0.1, 0) - 2) <= 1e-6);
  for (const speed of [3, 7]) assert.ok(Math.abs(crest(speed, 0.1, 2) - crest(speed, 0.1, 0)) <= 1e-6, `the crest changes at ${speed} m/s`);
  assert.equal(wake(3, -6, 0.1).success, false);
});
