import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../../internal/test/staging/assertRelationChange";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { minimumAcceleration } from "../../../internal/test/staging/minimumAcceleration";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeBox } from "../../../internal/test/staging/placeBox";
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

  test.each([0.42, 0.5])("a person sits down on a seat of %d m, leaning ahead, and rises from it", (seatHeight): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: seatHeight / 2, z: 0.25 }, mass: null, at: { x: 0, y: seatHeight / 2, z: -0.3 } });
    const played = playActs({
      bodies: [GROUND, body, stool],
      statements: [
        AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { type: "instant", id: "rises/begin" }, body: "a", on: onPart("stool", "top"), seconds: { lowers: 0.66, sits: 0.54 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0.08 }),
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
    assertActJoins(played, "a", [null, "seat", ...feet], ["sits/lowers", "sits/sits"]);
    assertCourseJoins(played, "a", [null, "seat", ...feet], ["rises/gathers", "rises/rises", "rises/stands", "rises/end"]);
    const pads = (act: string) => [1, 2, 3, 4].map((i) => act + "/way/touch" + i);
    const seated = ["rises/way/touch0", ...pads("rises")];
    assertRelationChange(played, played.second("sits/sits"), pads("sits"), seated);
    assertRelationChange(played, played.second("rises/gathers"), seated, pads("rises"));
    assertSupportRate(played, "a", "seat", "sits/sits", "lands");
    assertSupportRate(played, "a", "seat", "rises/gathers", "leaves");
  });

  test.each(["f-average", "m-average"] as const)("the seat bears %s throughout the wait before rising", (size) => {
    const body = placeAthlete("a", size, "floor");
    const { rear, centre } = standingSupport(body);
    // The everyday sit leaves a pause between the end of the descent and the rise.
    const bodies = [
      GROUND, body,
      placeBox({ id: "stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: { x: 0, y: 0.22, z: -0.3 } }),
    ];
    const down = AutoMovieMotionSeat.sit({ ...sit, until: at("rises/begin") });
    const up = {
      id: "rises", from: at("sits/end", 0.6), body: "a", on: sit.on,
      seconds: { gathers: 0.49, rises: 0.42, stands: 0.49 }, gatherLean: 0.35, riseLean: 0.1,
    };
    const played = playActs({ seconds: 3.8, bodies, statements: [down, AutoMovieMotionSeat.rise(up)] });
    const seated = played.second("sits/sits");
    const rise = played.second("rises/begin");
    const leaves = played.second("rises/gathers");
    const stood = played.second("rises/stands");
    assertNear(seated, 1.4, "sits down");
    assert.equal(played.second("sits/end"), seated);
    assertNear(rise - seated, 0.6, "waits on the seat");
    assertNear(leaves - rise, 0.49, "gathers on the seat");
    assertNear(played.second("rises/rises") - leaves, 0.42, "rises");
    assertNear(stood, 3.4, "stands");
    const pads = (act: string) => [1, 2, 3, 4].map((i) => act + "/way/touch" + i);
    const sitting = ["sits/way/touch0", ...pads("sits")];
    const gathering = ["rises/way/touch0", ...pads("rises")];
    assertRelationChange(played, seated, pads("sits"), sitting);
    assertRelationChange(played, (seated + rise) / 2, sitting, sitting);
    assertRelationChange(played, rise, sitting, gathering);
    assertRelationChange(played, leaves, gathering, pads("rises"));
    assertRelationChange(played, stood, pads("rises"), pads("rises"));
    assert.ok(played.motion.relations.every(({ statement, interval }) =>
      !statement.path.includes("footing") || interval.start === interval.end), "no interruption footing after a completed descent");
    const parts = [null, "chest", "seat", ...feet];
    assertActJoins(played, "a", parts, ["sits/lowers", "sits/sits", "rises/begin", "rises/gathers", "rises/rises", "rises/stands"]);
    assertSupportRate(played, "a", "seat", "sits/sits", "lands");
    assertSupportRate(played, "a", "seat", "rises/gathers", "leaves");
    const start = played.pose("a", 0);
    const top = played.frame("stool", "top", 0).position;
    const massAt = (second: number) => {
      const { position, rotation } = played.frame("a", "trunk", second);
      return position.z + AutoMovieGeometryQuaternion.rotateVector(rotation, centre).z;
    };
    for (const second of [seated, (seated + rise) / 2, rise, leaves]) {
      const pose = played.pose("a", second);
      assertNear(distanceOf(pose("seat").position, top), 0, "supported seat at " + second);
      for (const foot of feet)
        assertNear(distanceOf(pose(foot).position, start(foot).position), 0, foot + " bears at " + second);
    }
    // All mass is in the trunk. In the pause its projection is behind the
    // standing patches, so the stool is needed even while the feet stay put.
    assert.ok(massAt((seated + rise) / 2) < rear);
    assert.ok(massAt(stood) > rear);
    assertNear(played.frame("a", null, stood).position.y, start(null).position.y, "standing height", 0.04);

    // Cancel while gathering, before the seat is released. The existing
    // post-gather interruption exercises the opposite side of this handover.
    const cut = (rise + leaves) / 2;
    const interrupted = playActs({
      seconds: 3.8, bodies,
      statements: [
        down, AutoMovieMotionSeat.rise({ ...up, until: at("cut") }),
        { type: "instant", id: "cut", at: { type: "second", second: cut } },
      ],
    });
    assertCutParity.movingAct(played, interrupted, "rises", "a", "chest", "gathers");
    assertRelationChange(interrupted, seated, pads("sits"), sitting);
    assertRelationChange(interrupted, rise, sitting, gathering);
    assertRelationChange(interrupted, cut, gathering, []);
    assertRelationChange(interrupted, interrupted.second("rises/gathers"), [], []);
  });

  test("calling off one seat sequence during descent keeps the other person's delayed rise", () => {
    const { actOf, aside, placed, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 3.8,
      body: (who) => aside(who, placeAthlete(who, who === "named" ? "f-average" : "m-average", "floor")),
      props: [
        placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 2, y: -0.5, z: 0 } }),
        ...(["named", "beside"] as const).map((who) => placeBox({
          id: who + " stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: placed(who, { x: 0, y: 0.22, z: -0.3 }),
        })),
      ],
      numbers: {
        sits: span(0.63, "way/down/lowers", "way/down/sits"),
        rises: span(0.42, "way/up/gathers", "way/up/rises"),
      },
      cut: ["way/down/begin", "way/down/lowers", "seat"],
      act: (who, { sits, rises }, stop) => {
        const on = onPart(who + " stool", "top");
        // The parent owns both acts. Calling it off also cancels the future
        // rise, unlike a direct sit interruption with its own recovery footing.
        return [{
          type: "group", id: actOf(who), statements: [{
            type: "group", id: "way", ...stop,
            statements: [
              AutoMovieMotionSeat.sit({
                ...sit, id: "down", body: who, on, until: at("up/begin"), seconds: { lowers: 0.77, sits },
              }),
              AutoMovieMotionSeat.rise({
                id: "up", from: at("down/end", 0.6), body: who, on,
                seconds: { gathers: 0.49, rises, stands: 0.49 }, gatherLean: 0.35, riseLean: 0.1,
              }),
            ],
          }],
        }];
      },
      holds: (played, who) => {
        const time = (name: string) => secondOf(played, who, "way/" + name);
        const path = (name: string) => actOf(who) + "/way/" + name;
        const seated = time("down/sits");
        const gathers = time("up/begin");
        assertNear(gathers - seated, 0.6, who + " waits before rising");
        assertNear(time("up/gathers") - gathers, 0.49, who + " gathers");
        assertNear(time("up/stands") - time("up/rises"), 0.49, who + " finishes rising");
        const parts = [null, "chest", "seat", ...feet];
        assertActJoins(played, who, parts, ["down/lowers", "down/sits", "up/begin", "up/gathers", "up/rises", "up/stands"].map(path));
        assertSupportRate(played, who, "seat", path("down/sits"), "lands");
        assertSupportRate(played, who, "seat", path("up/gathers"), "leaves");
        const top = played.frame(who + " stool", "top", 0).position;
        const start = played.pose(who, 0);
        for (const second of [seated, (seated + gathers) / 2, gathers, time("up/gathers")]) {
          const pose = played.pose(who, second);
          assertNear(distanceOf(pose("seat").position, top), 0, who + " stays seated");
          for (const foot of feet)
            assertNear(distanceOf(pose(foot).position, start(foot).position), 0, who + " keeps " + foot);
        }
        assertNear(played.frame(who, null, time("up/stands")).position.y, start(null).position.y, who + " stands again", 0.04);
      },
    });
  });

  test("a cut after gathering releases the feet without reattaching the seat", () => {
    const played = playActs({
      bodies: [
        GROUND, placeAthlete("a", "f-average", "floor"),
        placeBox({ id: "stool", half: { x: 0.25, y: 0.21, z: 0.25 }, mass: null, at: { x: 0, y: 0.21, z: -0.3 } }),
      ],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 1.7 } },
        AutoMovieMotionSeat.sit({ ...sit, until: at("rises/begin"), seconds: { lowers: 0.66, sits: 0.54 }, leans: 0.08 }),
        AutoMovieMotionSeat.rise({
          id: "rises", from: at("sits/end"), until: at("cut"), body: "a", on: sit.on,
          seconds: { gathers: 0.35, rises: 0.3, stands: 0.35 }, gatherLean: 0.43, riseLean: 0.1,
        }),
      ],
    });
    assertNear(played.second("rises/gathers"), 1.55, "leaves the seat");
    assertNear(played.second("rises/end"), 2.2, "planned stand survives cancellation");
    assertMovingCut(played, "a", "seat", 1.7);
    assertCutParity.release(played, 1.7);
    assertActJoins(played, "a", [null, "seat", ...feet], ["rises/gathers", "cut"]);
    assertRelationChange(played, 1.7, [1, 2, 3, 4].map((i) => "rises/way/touch" + i), []);
  });

  /** A sitter who is called off so many seconds after the begin. */
  const calledOff = (cut: number): Parameters<typeof playActs>[0] => ({
    seconds: 1.6,
    bodies: [
      GROUND, placeAthlete("a", "f-average", "floor"),
      placeBox({ id: "stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: { x: 0, y: 0.22, z: -0.3 } }),
    ],
    statements: [AutoMovieMotionSeat.sit({ ...sit, until: { ...STAGE_START, offset: cut } })],
  });

  // At 0.2 s the weight is still well over the feet. At 0.6 s it is 5 mm before the rear of the
  // heels and goes back, but the way there is balanced until `lowers`, so the feet still bear it.
  test.each([0.2, 0.6])("a person who is stopped at %d s on the way to a seat does not rest on it", (cut): void => {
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
    const footing = [0, 1, 2, 3].map((i) => "sits/footing/way/bears" + i);
    const arrival = played.second("sits/sits");
    assertNear(played.second("sits/footing/contact"), cut, "the feet take over at the interruption");
    assertNear(arrival, 1.4, "the planned seat arrival survives the interruption");
    assertRelationChange(played, cut, [1, 2, 3, 4].map((i) => "sits/way/touch" + i), footing);
    assertRelationChange(played, arrival, footing, []);
    assertCutParity.release(played, arrival);
    assertActJoins(played, "a", [null, "seat", "leftHeel", "leftToePads", "rightHeel", "rightToePads"], ["sits/footing/contact", "sits/sits"]);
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
