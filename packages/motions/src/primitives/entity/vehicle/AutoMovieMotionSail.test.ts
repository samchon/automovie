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
