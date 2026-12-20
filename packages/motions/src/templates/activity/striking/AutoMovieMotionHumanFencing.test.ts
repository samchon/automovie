import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanReaction as Reaction } from "../../expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanFencing as Fencing } from "./AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanMelee as Melee } from "./AutoMovieMotionHumanMelee";
import { AutoMovieMotionHumanStrike as Strike } from "./AutoMovieMotionHumanStrike";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.test.ts",
  line: 54, column: 10,
};

// Reaction's grip at the blade shoulder with the Knight's 80 cm point and true edge.
const sword: IAutoMovieMotionPerformance.IProp = {
  id: "sword", location, frame: movementRig.ORIGIN,
  held: { subject: "a", side: "right", site: "grip" },
  points: {
    grip: { point: movementRig.ORIGIN.position, normal: { x: 0, y: 1, z: 0 } },
    point: { point: { x: 0, y: 0.8, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    edge: { point: { x: 0, y: 0, z: 0.0524 / 2 }, normal: { x: 0, y: 0, z: 1 } },
  },
};

// Independent blocking at the weapon display and pickup marks.
const high: IAutoMovieRigidTransform = {
  position: { x: -0.2, y: 1.4, z: 0.35 }, rotation: movementRig.ORIGIN.rotation,
};
const low: IAutoMovieRigidTransform = {
  position: { x: -0.25, y: 0.95, z: 0.2 }, rotation: movementRig.ORIGIN.rotation,
};

function guard(name: "low" | "high", pose: IAutoMovieRigidTransform): Fencing.IPlay {
  return {
    ...Fencing.guard({
      blade: "sword", side: "right", guard: name,
      goal: { type: "world", transform: pose }, raise: 0.8, hold: 0.6,
    }),
    name,
  };
}

function prepare(plays: readonly Fencing.IPlay[], prop: IAutoMovieMotionPerformance.IProp = sword) {
  return motionSession().motion.prepare({
    type: "performance", id: "blade", location, props: [prop],
    performers: [humanPerformer(location, "a", plays)],
  }, { frames: [
    { type: "site", performer: "a", path: ["gripRight"] },
    { type: "joint", performer: "a", path: ["leftHand"] },
    { type: "joint", performer: "a", path: ["chest"] },
  ] });
}

function blade(reader: IAutoMoviePerformanceReader, filmSecond: number, site?: string): IAutoMovieRigidTransform {
  const result = reader.prop("sword", { filmSecond }, site);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function gripped(reader: IAutoMoviePerformanceReader, time: number): void {
  const grip = readPerformance(reader, time).performers[0]!.frames[0]!.world.translation;
  assert.ok(vclose(blade(reader, time, "grip").position, grip, Tolerance.FILM_SITE));
}

test("a high guard survives a flinch while the free hand covers the face", () => {
  const result = prepare([guard("low", low), guard("high", high), Reaction.flinch({
    target: { kind: "point", frame: "world", at: { x: 0, y: 1.6, z: 1 } },
    lean: 15, shift: 0.08, duck: 0,
    left: {
      effector: { type: "hand", side: "left", surface: "fist" },
      target: { type: "site", site: "cheekLeft" },
    },
    right: {
      effector: { type: "hand", side: "right", surface: "fist" },
      target: { type: "site", site: "cheekRight" },
    },
  })]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const [first, second, reaction] = reader.actions;
  assert.ok(first && second && reaction);
  const a = first.decisive, b = second.decisive, peak = reaction.decisive;
  assert.ok(a !== null && b !== null && peak !== null);
  assert.ok(nclose(a, 0.8) && nclose(b, 2.2) && nclose(peak, 3));
  assert.ok(blade(reader, b, "point").position.y > blade(reader, a, "point").position.y);
  for (const time of [b, reaction.entry, reader.interval.end, peak, b]) {
    gripped(reader, time);
    if (time !== peak) {
      const pose = blade(reader, time);
      assert.ok(vclose(pose.position, high.position, Tolerance.FILM_SITE));
      assert.ok(qclose(pose.rotation, high.rotation));
    }
  }
  const [, hand, chest] = readPerformance(reader, peak).performers[0]!.frames;
  assert.ok(hand!.world.translation.y > chest!.world.translation.y);
  assert.ok(reader.custody.some(({ prop, site, interval }) =>
    prop === "sword" && site === "gripRight" && interval.start === 0 && interval.end === reader.interval.end));
});

test("parry takes over the guarded wrist and aligns the point and edge on one grip", () => {
  const result = prepare([guard("high", high), Strike.parry({
    blade: "sword", side: "right", axis: { from: "grip", to: "point", edge: "edge" }, along: 0,
    line: { type: "world", transform: low }, approach: 0.8, hold: 0.6,
  })]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const parry = reader.actions[1]!;
  assert.ok(parry.decisive !== null && parry.decisive > parry.entry);
  assert.ok(vclose(blade(reader, parry.entry).position, high.position, Tolerance.FILM_SITE));
  for (const time of [parry.interval.end, parry.decisive, parry.interval.end]) {
    gripped(reader, time);
    assert.ok(vclose(blade(reader, time, "grip").position, low.position, Tolerance.FILM_SITE));
    assert.ok(vclose(blade(reader, time, "point").position, { ...low.position, z: low.position.z + 0.8 },
      Tolerance.FILM_SITE));
    assert.ok(vclose(blade(reader, time, "edge").position, { ...low.position, y: low.position.y + 0.0524 / 2 },
      Tolerance.FILM_SITE));
  }
  gripped(reader, (parry.entry + parry.decisive) / 2);
});

test("the guard refuses a weapon held by the other hand", () => {
  const result = prepare([guard("high", high)], {
    ...sword, held: { subject: "a", side: "left", site: "grip" },
  });
  assert.ok(!result.success);
  assert.match(JSON.stringify(result.errors), /grip|held|hand/i);
});

test("a forward knife stab lands the point and returns the grip without a handoff", () => {
  // The knife has a 178 mm blade. Use the display mark and the weapon test's contact speed.
  const knife: IAutoMovieMotionPerformance.IProp = {
    ...sword, id: "knife",
    points: {
      grip: sword.points.grip!,
      point: { point: { x: 0, y: 0.178, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
  };
  const result = prepare([Melee.knifeStab({
    blade: "knife", side: "right", target: { type: "world", transform: high },
    outcome: { type: "land" }, speed: 6, follow: 0,
    delivery: 0.35, followSeconds: 0, recovery: 0.5,
  })], knife);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  function at(filmSecond: number, site: string) {
    const frame = reader.prop("knife", { filmSecond }, site);
    if (!frame.success) assert.fail(JSON.stringify(frame.errors));
    return frame.value.position;
  }
  const time = reader.actions[0]!.decisive;
  assert.ok(time !== null && nclose(time, 0.35));
  assert.ok(vclose(at(time, "point"), high.position, Tolerance.FILM_SITE));
  assert.ok(vclose(at(time, "grip"), { ...high.position, z: high.position.z - 0.178 }, Tolerance.FILM_SITE));
  assert.ok(vclose(at(reader.interval.end, "grip"), at(0, "grip"), Tolerance.FILM_SITE));
  assert.ok(reader.custody.some(({ prop, site, interval }) =>
    prop === "knife" && site === "gripRight" && interval.start === 0 && interval.end === reader.interval.end));
});

test("a taken blade refuses a missing parry instead of following an unplaced weapon", () => {
  const parry = { performer: "b", action: "parry" };
  const result = prepare([Strike.taken({
    blade: "sword", side: "right", axis: { from: "grip", to: "point", edge: "edge" },
    along: 1, against: parry, share: 0, until: parry,
  })]);
  assert.ok(!result.success);
  assert.match(JSON.stringify(result.errors), /parry/);
});
