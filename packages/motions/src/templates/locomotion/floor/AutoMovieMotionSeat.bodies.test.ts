import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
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

  const feet = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
  const sit = {
    id: "sits", body: "a", from: STAGE_START, on: onPart("stool", "top"),
    seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0,
  };

  test("an interrupted sit preserves only the four standing contacts until the planned arrival", () => {
    const before = poses;
    const plain = AutoMovieMotionSeat.sit(sit);
    const until = { ...STAGE_START, offset: 0.6 };
    const stopped = AutoMovieMotionSeat.sit({ ...sit, until });
    const original = readSupports(plain, "a");
    const cut = readSupports(stopped, "a");
    assert.deepEqual(original.beats, ["begin", "lowers", "sits", "end"]);
    assert.deepEqual(original.beats.map(original.sites), [feet, feet, [...feet, "seat"], [...feet, "seat"]]);
    assert.deepEqual([cut.delay("lowers"), cut.delay("sits")], [0.77, 0.63]);
    assert.ok(plain.statements.every(({ id }) => id !== "footing"));
    assert.equal(original.way.until, undefined);
    assert.deepEqual(cut.way.until, until);
    assert.deepEqual(cut.way.statements, original.way.statements);
    const footing = findStatement(stopped, "footing", "group");
    assert.deepEqual(findStatement(footing, "begin", "instant").bounds, [{ after: until, least: 0, most: 0 }]);
    const carried = readSupports(footing, "a");
    assert.deepEqual(carried.way.until, at("@Passage/sits"));
    assert.deepEqual(carried.sites("contact"), feet);
    for (const [i, part] of feet.entries()) {
      const held = findStatement(carried.way, "bears" + i, "relation");
      const initial = findStatement(original.way, "touch" + (i + 1), "relation");
      const interrupted = findStatement(cut.way, "touch" + (i + 1), "relation");
      assert.equal(held.a, interrupted.a, part);
      assert.ok(held.b.type === "offset" && interrupted.b.type === "offset");
      assert.equal(held.b.from, interrupted.b.from, part);
      assert.equal(held.hold, interrupted.hold, part);
      assert.deepEqual(held.a, initial.a, part);
      assert.deepEqual(held.b, initial.b, part);
      assert.deepEqual(held.hold, initial.hold, part);
    }
    assert.equal(poses, before);
  });

  test("the seat share changes only the intermediate descent and the same seat bears the rise until gathering", () => {
    const descent = (lowerShare: number) => {
      const group = AutoMovieMotionSeat.sit({ ...sit, lowerShare });
      const seat = courseGoals(group, "a").frame("lowers", "seat");
      assert.ok(seat.in.type === "between");
      const [stood, on] = seat.in.members;
      assert.deepEqual(stood!.frame, { type: "held", at: at("@Passage/begin"), frame: onPart("a", "seat") });
      assert.deepEqual(on!.frame, sit.on);
      assertNear(numberOf(stood!.weight), 1 - lowerShare, "standing share");
      assertNear(numberOf(on!.weight), lowerShare, "seat share");
      const landing = findStatement(group, "way/touch0", "relation");
      assert.deepEqual(landing.a, sit.on);
      assert.deepEqual(landing.during, { type: "interval", from: at("@Passage/sits"), to: null });
      assert.deepEqual(landing.begin?.approach?.from, at("@Passage/lowers"));
      assert.deepEqual(courseGoals(group, "a").frame("sits").in, sit.on);
      return findStatement(group, "way", "group").statements.filter(({ id }) => id !== "named0At0");
    };
    assert.deepEqual(descent(0.35), descent(0.65));
    const rise = assertCutDeclaration(AutoMovieMotionSeat.rise, {
      id: "rises", body: "a", from: at("sits/end"), on: sit.on,
      seconds: { gathers: 0.35, rises: 0.3, stands: 0.45 }, gatherLean: 0.43, riseLean: 0.1,
    });
    const course = readSupports(rise, "a");
    assert.deepEqual(course.beats, ["begin", "gathers", "rises", "stands", "end"]);
    assert.deepEqual(course.beats.map(course.sites), [[...feet, "seat"], feet, feet, feet, feet]);
    assert.deepEqual(["gathers", "rises", "stands"].map(course.delay), [0.35, 0.3, 0.45]);
    assert.deepEqual(findStatement(course.way, "touch0", "relation").a, sit.on);
    const goals = courseGoals(rise, "a");
    assert.deepEqual(goals.frame("gathers", "chest").in, sit.on);
    assert.deepEqual(goals.frame("rises", "chest").in, goals.frame("stands").in);
    assert.notDeepEqual(goals.frame("stands").in, sit.on);
  });

  function standingSupport(body: ReturnType<typeof placeAthlete>) {
    const { rig } = body;
    assert.ok(rig.type === "rig");
    const trunk = rig.links.find(({ id }) => id === "trunk")?.mass;
    assert.ok(trunk && trunk.mass > 0);
    assert.ok(rig.links.every(({ id, mass }) => id === "trunk" || !mass?.mass));

    const frame = initialFrames(body);
    const edges = feet.flatMap((name) => {
      const site = rig.sites?.find(({ id }) => id === name);
      assert.ok(site?.surface.type === "patch");
      const { position, rotation } = frame(name);
      assertNear(position.y, 0, name, 1e-10);
      const friction = rig.materials?.find(({ id }) => id === site.material)?.friction;
      assert.ok(typeof friction === "number");
      return site.surface.outline.map(({ x, z }) => {
        const offset = AutoMovieGeometryQuaternion.rotateVector(rotation, { x, y: 0, z });
        return position.z + offset.z;
      });
    });
    return { rear: Math.min(...edges), centre: trunk.centre };
  }

  test("the four standing patches keep the interruption fixture within 4 to 5 mm of the rear edge", () => {
    const before = poses;
    const { rear } = standingSupport(placeAthlete("a", "f-average", "floor"));
    // The 0.6 s cut of 8953b14 supplies the contact fixture for the Kinematics reserve controls.
    const margin = -0.05354832228 - rear;
    assert.ok(margin > 0.004 && margin < 0.005);
    assert.equal(poses, before);
  });
});
