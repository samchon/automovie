import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieKinematicsMassSupport } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { minimumAcceleration } from "../../../internal/test/staging/minimumAcceleration";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

let poses = 0;
useStageCompiler({
  observe({ type, name }) {
    if (type === "execute" && name === "stagingCompilation.pose") ++poses;
  },
});

describe("Sitting down and rising from a seat", (): void => {
  test("the downward seat normal keeps the forward tangent of a standing person", (): void => {
    for (const size of ["f-small", "f-average", "m-large"] as const) {
      const { rotation } = initialFrames(placeAthlete("a", size, "floor"))("seat");
      assert.equal(AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 }).y, -1);
      assert.equal(AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }).z, 1);
    }
  });

  test("the same feet at an interrupted sit can bear the static pose and miss its accelerating one", () => {
    const body = placeAthlete("a", "f-average", "floor");
    const { rig } = body;
    assert.ok(rig.type === "rig");
    const trunk = rig.links.find(({ id }) => id === "trunk")?.mass;
    assert.ok(trunk && trunk.mass > 0);
    assert.ok(rig.links.every(({ id, mass }) => id === "trunk" || !mass?.mass));

    const stopped = AutoMovieMotionSeat.sit({
      id: "sits", body: "a", from: STAGE_START, on: onPart("stool", "top"),
      seconds: { lowers: 0.77, sits: 0.63 }, until: { ...STAGE_START, offset: 0.6 },
    });
    const footing = stopped.statements.find(({ id }) => id === "footing");
    assert.ok(footing?.type === "group");
    const sites = readSupports(footing, "a").sites("contact");
    assert.deepEqual(sites, ["leftHeel", "leftToePads", "rightHeel", "rightToePads"]);
    const frame = initialFrames(body);
    const contacts = sites.map((name, relation): AutoMovieKinematicsMassSupport.IContact => {
      const site = rig.sites?.find(({ id }) => id === name);
      assert.ok(site?.surface.type === "patch");
      const { position, rotation } = frame(name);
      assertNear(position.y, 0, name, 1e-10);
      const corners = site.surface.outline.map(({ x, z }) => {
        const offset = AutoMovieGeometryQuaternion.rotateVector(rotation, { x, y: 0, z });
        return { x: position.x + offset.x, y: 0, z: position.z + offset.z };
      });
      const friction = rig.materials?.find(({ id }) => id === site.material)?.friction;
      assert.ok(typeof friction === "number");
      return {
        relation, corners, normal: { ...ORIGIN, y: 1 }, friction,
        habit: null, most: null, pull: 0, share: null, force: null,
      };
    });

    // Root at the 0.6 s cut of 8953b14. Keep the upright trunk, flat patches
    // and height fixed to isolate acceleration from any change in the contacts.
    const centre = { x: 0.01419943653, y: 0.71728529288 + trunk.centre.y, z: -0.05354832228 };
    const rear = Math.min(...contacts.flatMap(({ corners }) => corners.map(({ z }) => z)));
    const margin = centre.z - rear;
    assert.ok(margin > 0.004 && margin < 0.005);
    // With zero turning the ground intersection is z - height * acceleration / gravity.
    const limit = margin * STAGE_GRAVITY / centre.y;
    const before = poses;
    for (const factor of [0, 2, -2]) {
      const support = AutoMovieKinematicsMassSupport.measure({
        mass: trunk.mass, gravity: { ...ORIGIN, y: -STAGE_GRAVITY }, centre,
        acceleration: { ...ORIGIN, z: factor * limit }, turning: ORIGIN, force: ORIGIN, moment: ORIGIN,
        contacts, tolerance: 0.001, loads: false,
      });
      assert.ok(support.success);
      assertNear(support.value.reserve, (1 - factor) * margin, "signed reserve", 0.001);
      assert.equal(support.value.reserve < 0, factor === 2);
    }
    assert.equal(poses, before);
  });

  test.each([0.42, 0.5])("a person sits down on a seat of %d m, leaning ahead, and rises from it", (seatHeight): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: seatHeight / 2, z: 0.25 }, mass: null, at: { x: 0, y: seatHeight / 2, z: -0.3 } });
    const played = playActs({
      bodies: [GROUND, body, stool],
      statements: [
        AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { type: "instant", id: "rises/begin" }, body: "a", on: onPart("stool", "top"), seconds: { lowers: 0.66, sits: 0.54 }, leans: 0.08 }),
        AutoMovieMotionSeat.rise({ id: "rises", from: { type: "instant", id: "sits/end" }, body: "a", on: onPart("stool", "top"), seconds: { gathers: 0.35, rises: 0.3, stands: 0.35 }, gatherLean: 0.43, riseLean: 0.1 }),
      ],
    });
    assertNear(played.second("sits/lowers"), 0.55 * 1.2, "sits lowers");
    assertNear(played.second("sits/sits"), 1.2, "sits arrives");
    assertNear(played.second("rises/gathers"), 1.2 + 0.35, "rises gathers");
    assertNear(played.second("rises/rises"), 1.2 + 0.65, "rises rises");
    assertNear(played.second("rises/stands"), 2.2, "rises stands");
    assertNear(played.frame("a", "seat", 1.2).position.y, seatHeight, "seat rests at stool height", 0.03);
    assert.ok(played.frame("a", "chest", 1.2).position.z > played.frame("a", null, 1.2).position.z + 0.02, "leans brings chest ahead of hips");
    assertNear(played.frame("a", null, 2.2).position.y, played.frame("a", null, 0).position.y, "rises back to standing height", 0.04);
    assertNear(distanceOf(played.frame("a", null, 1.2, "left").position, played.frame("a", null, 1.2).position), 0, "it rises from where it sat", 0.005);
  });

  /** A sitter who is called off so many seconds after the begin. */
  const calledOff = (cut: number): Parameters<typeof playActs>[0] => ({
    seconds: 1.6,
    bodies: [
      GROUND, placeAthlete("a", "f-average", "floor"),
      placeBox({ id: "stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: { x: 0, y: 0.22, z: -0.3 } }),
    ],
    statements: [AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { ...STAGE_START, offset: cut }, body: "a", on: onPart("stool", "top"), seconds: { lowers: 0.77, sits: 0.63 } })],
  });

  // At 0.6 s the weight is 5 mm before the rear of the heels and goes back at about 0.07 m/s. Feet
  // that stay can stop no weight whose place plus speed / sqrt(g / height) lies behind them, here by
  // about 16 mm.
  test("a person who is stopped as the weight leaves the feet is told to fall", (): void => {
    const { played, errors } = drawActs(calledOff(0.6));
    const missed = played.report.statements.flatMap(({ statement, answers }) =>
      answers.some(({ outcome }) => outcome.type !== "met") ? [statement.path.join("/")] : []);
    assert.ok(errors.length > 0 && missed.length > 0, JSON.stringify({ missed, errors: errors.map(({ reason }) => reason) }));
  });

  test("a person who is stopped on the way to a seat does not rest on it", (): void => {
    // The weight is still well over the feet, so that they can stop it.
    const cut = 0.2;
    const previous = poses;
    const played = playActs(calledOff(cut), ({ motion, reader }) => {
      // Keep the two sides of the cut separate from the first interval after it.
      // The first violated limit need not name all of the held feet.
      const index = motion.bodies.findIndex(({ id }) => id === "a");
      const mover = motion.bodies[index];
      if (!mover) return "Missing sitter at cancellation";
      const read = (second: number, side: "left" | "right") => {
        const sample = reader.read({ second, side, rates: true }).bodies[index];
        return sample?.type === "present" ? sample : null;
      };
      const left = read(cut, "left");
      const right = read(cut, "right");
      const feet = mover.rig.coordinates.flatMap(({ of, axis }, i) => {
        if (axis !== "flexion" || !/^(left|right)(Foot|Toes)$/u.test(of)) return [];
        const second = motion.curves[mover.coordinates[i]!]?.times.find(time => time > cut);
        if (second === undefined) return [];
        const end = read(second, "left");
        const required = right?.rates && end?.rates
          ? minimumAcceleration(second - cut, right.values[i]!, end.values[i]!, right.rates[i]!, end.rates[i]!)
          : null;
        return [{
          of, second, required,
          values: [left?.values[i], right?.values[i], end?.values[i]],
          rates: [left?.rates?.[i], right?.rates?.[i], end?.rates?.[i]],
        }];
      });
      return JSON.stringify({ cancellation: cut, feet });
    });
    const solved = poses;
    assert.ok(solved > previous, "the stop required a pose solve");
    const index = played.motion.bodies.findIndex(({ id }) => id === "a");
    const read = (second: number, side: "left" | "right") => {
      const reading = played.reader.read({ second, side, rates: true });
      const sample = reading.bodies[index];
      assert.ok(sample?.type === "present" && sample.velocities && sample.rates);
      return {
        speeds: [...sample.velocities, ...sample.rates], root: sample.frames.subarray(0, 3),
        values: sample.values, rates: sample.rates, frame: played.pose("a", reading),
      };
    };
    const before = read(cut, "left");
    const after = read(cut, "right");
    assert.ok(before.speeds.some((v) => Math.abs(v) > 1e-8), "sitting down had already begun");
    before.root.forEach((value, i) => assertNear(after.root[i]!, value, `root position ${i} at cancellation`, 1e-8));
    before.speeds.forEach((value, i) => assertNear(after.speeds[i]!, value, `speed ${i} at cancellation`, 1e-8));
    const height = played.frame("a", "seat", 1.4).position.y;
    assert.ok(height > 0.44 + 0.05, `cancelled sit stops before resting on stool, seat at ${height} m`);
    const initial = played.pose("a", 0);
    const sites = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((site) =>
      ({ site, start: initial(site).position }));
    for (const [second, side, frame] of [
      [cut, "left", before.frame], [cut, "right", after.frame],
      [1, "right", played.pose("a", 1)], [1.4, "left", played.pose("a", 1.4, "left")],
    ] as const) {
      for (const { site, start } of sites) {
        const held = frame(site).position;
        for (const axis of ["x", "y", "z"] as const)
          assertNear(held[axis], start[axis], `${site} ${axis} at ${second} s from the ${side}`, 0.001);
      }
      assert.equal(poses, solved, "reading the held feet must not solve another pose");
    }

    // Continuity at the cut alone misses a jump just inside the first recovery piece.
    // Read all four joints at the earliest of their next knots, before any change of rate.
    const mover = played.motion.bodies[index]!;
    const feet = ["leftFoot", "leftToes", "rightFoot", "rightToes"].map((of) => {
      const i = mover.rig.coordinates.findIndex((one) => one.of === of && one.axis === "flexion");
      assert.ok(i >= 0, of);
      const joint = mover.rig.rig.joints?.find(({ id }) => id === of);
      assert.ok(joint?.motion.type === "axes");
      const limit = joint.motion.axes.find(({ id }) => id === "flexion")?.acceleration;
      assert.ok(limit !== undefined);
      const curve = played.motion.curves[mover.coordinates[i]!];
      return { of, i, limit, next: curve?.times.find((time) => time > cut) ?? 1 };
    });
    const second = Math.min(1, ...feet.map(({ next }) => next));
    const end = read(second, "left");
    for (const { of, i, limit } of feet) {
      assertNear(after.values[i]!, before.values[i]!, `${of} angle at cancellation`, 1e-8);
      const required = minimumAcceleration(second - cut, after.values[i]!, end.values[i]!, after.rates[i]!, end.rates[i]!);
      assert.ok(required.fixed <= limit, `${of} ${cut} to ${second} s needs ${required.fixed} deg/s², limit ${limit}`);
    }
    assert.equal(poses, solved);
  });
});
