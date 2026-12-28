import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

const START = { body: "actor", from: at("start") };
const GROUND = onPart("ground", "top");
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const byName = (a: string, b: string): number => a === b ? 0 : a < b ? -1 : 1;

describe("Declared supports during changes of stance", (): void => {
  test.each(["f-small", "f-average", "m-large"] as const)("the seat and lower back bear together during a roll for %s", (size) => {
    const body = placeAthlete(START.body, size, "floor", "rounded");
    const read = (degrees: number, height: number) => initialFrames({ ...body, start: {
      in: { type: "world" }, place: { position: { ...ORIGIN, y: height }, rotation: rotatedBy("x", degrees) },
    } });
    const rest = read(0, 0);
    const seat = rest("seat").position;
    const back = rest("lowerBack").position;
    // The chord between the two fixed sites must be horizontal.
    const roll = -M.degrees(M.atan2(back.y - seat.y, seat.z - back.z));
    const radial = Q.rotateVector(rest("seat").rotation, { ...ORIGIN, y: 1 });
    const radius = Math.hypot(seat.y, seat.z);
    assertNear(distanceOf(radial, { x: 0, y: seat.y / radius, z: seat.z / radius }), 0, "out from the hip", 1e-10);
    for (const tilt of [0, -13, -45, roll]) {
      const pose = read(tilt, -read(tilt, 0)("seat").position.y);
      for (const part of ["seat", "lowerBack"]) {
        const { position, rotation } = pose(part);
        if (part === "lowerBack" && tilt !== roll) {
          assert.ok(position.y > 0.001);
          continue;
        }
        assertNear(position.y, 0, part, 0.001);
        const normal = Q.rotateVector(rotation, { x: 0, y: 1, z: 0 });
        assert.ok(-normal.y >= M.cos(M.radians(50)), `${part} normal at ${tilt}: ${normal.y}`);
      }
    }
  });

  for (const side of ["left", "right"] as const) {
    test(`transfers from the ${side} knee to the other foot without a gap`, (): void => {
      const other = side === "left" ? "right" : "left";
      for (const on of ["one", "both", "heels"] as const)
        for (const rises of [false, true])
          for (const hold of [0, 0.3]) {
            const { sites, beats } = supports(AutoMovieMotionKneel.kneel({
              ...START, ground: GROUND, id: "kneel", side, on, rises,
              seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold },
            }));
            assert.equal(beats.includes("kept"), hold > 0);
            assert.equal(beats.includes("rest"), rises);
            const knees = (beat: string) => sites(beat).filter((part) => part.endsWith("Knee"));
            assert.deepEqual(knees("down"), [`${side}Knee`]);
            if (on === "one") {
              // With no hold the first knee lifts at the start of the return.
              assert.deepEqual(knees("settled"), rises && hold === 0 ? [] : [`${side}Knee`]);
              if (rises && hold > 0) assert.deepEqual(knees("kept"), []);
            } else assert.deepEqual(knees("settled"), ["leftKnee", "rightKnee"]);
            if (rises && on !== "one") {
              assert.deepEqual(knees("passesUp"), [`${side}Knee`]);
              assert.deepEqual(sites("plants"), [`${side}ToePads`, `${other}Heel`, `${other}ToePads`].sort(byName));
            }
            assert.deepEqual(sites("end"), rises ? FEET : sites("settled"));
          }
    });

    test(`matches floor contacts across each descent and return with the ${side} foot first`, (): void => {
      for (const [onto, last] of [
        ["seat", "seated"], ["back", "supine"], ["front", "prone"], ["hands", "plank"], ["fours", "fours"],
      ] as const) {
        const standing = { ...START, ground: GROUND, side, still: 0.3 };
        for (const custom of [false, true]) {
          const down = supports(AutoMovieMotionFloor.down({
            ...standing, id: "down", onto, until: at("up/begin"),
            ...(custom ? { seconds: { [last]: 1.1 } } : {}),
          }));
          const up = supports(AutoMovieMotionFloor.up({
            ...standing, id: "up", off: onto, from: at("down/end"), stood: START.from,
            ...(custom ? { seconds: { stands: 0.9 } } : {}),
          }));
          assert.deepEqual(down.beats.slice(-2), [last, "end"]);
          assert.deepEqual(up.beats.slice(-2), ["stands", "end"]);
          assert.deepEqual(down.sites("begin"), FEET);
          assert.deepEqual(down.sites(last), up.sites("begin"), onto);
          assert.deepEqual(up.sites("end"), FEET);
          if (onto === "back") {
            const seated = [...FEET, "seat"];
            const rolling = [...seated, "lowerBack"].sort(byName);
            const supine = [...rolling, "upperBack", "headBack"].sort(byName);
            assert.deepEqual(down.sites("seated"), seated);
            assert.deepEqual(down.sites("rolls"), rolling);
            assert.deepEqual(down.sites("supine"), supine);
            assert.deepEqual(up.sites("begin"), supine);
            assert.deepEqual(up.sites("supine"), rolling);
            assert.deepEqual(up.sites("rolls"), seated);
          }
          if (onto === "fours") {
            const toes = ["leftToePads", "rightToePads"];
            const palms = ["leftPalm", "rightPalm"];
            const other = side === "left" ? "right" : "left";
            assert.deepEqual(down.sites("still"), toes);
            assert.deepEqual(down.sites("folds"), [...toes, ...palms].sort(byName));
            assert.deepEqual(down.sites("tips"), [...palms, `${other}ToePads`].sort(byName));
            assert.deepEqual(down.sites("stepped"), [...palms, `${side}Knee`, `${side}ToePads`].sort(byName));
            assert.deepEqual(down.sites("fours"), [...toes, ...palms, "leftKnee", "rightKnee"].sort(byName));
          }
          if (custom) {
            assert.equal(down.delay(last), 1.1);
            assert.equal(up.delay("stands"), 0.9);
          }
          assert.equal(down.delay("still"), 0.3);
          assert.equal(up.delay(last), 0.3);
        }
      }
      const tabled = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.5 }, { at: 1, value: 0.2 }] };
      const downCustomStill = supports(AutoMovieMotionFloor.down({
        ...START, id: "downStill", onto: "seat", ground: GROUND, side, still: tabled, seconds: { seated: tabled },
      }));
      assert.deepEqual(downCustomStill.delay("seated"), tabled);
      const upCustomStill = supports(AutoMovieMotionFloor.up({
        ...START, id: "upStill", off: "seat", ground: GROUND, side, from: at("downStill/end"), stood: START.from, still: tabled,
      }));
      assert.deepEqual(downCustomStill.delay("still"), tabled);
      assert.deepEqual(upCustomStill.delay("seated"), tabled);
    });
  }

  test("the prone handover admits a straight knee with both toe pads flat at their declared places", () => {
    const down = supports(AutoMovieMotionFloor.down({ ...START, id: "down", onto: "front", ground: GROUND, still: 0.3 }));
    const up = supports(AutoMovieMotionFloor.up({
      ...START, id: "up", off: "front", ground: GROUND, from: at("down/end"), stood: START.from, still: 0.3,
    }));
    const sites = ["abdomen", "leftToePads", "rightToePads", "sternum"];
    for (const [act, beat] of [[down, "prone"], [up, "begin"]] as const) {
      assert.deepEqual(act.sites(beat), sites);
      const pads = act.way.statements.flatMap((one) => {
        if (one.type !== "relation" || one.b.type !== "offset" || one.b.from.type !== "body" ||
            !one.b.from.frame?.endsWith("ToePads") || one.a.type !== "carried") return [];
        const { to } = one.a;
        assert.ok(to.type === "aligned" && to.place.type === "held" && to.place.frame.type === "offset");
        assert.deepEqual(to.place.frame.shift?.z, limbsOf(START.body).leg(-0.92));
        return [one.b.from.frame];
      });
      assert.deepEqual(pads.sort(byName), ["leftToePads", "rightToePads"]);
    }

    for (const size of ["f-small", "f-average", "m-large"] as const) {
      const body = placeAthlete(START.body, size, "floor");
      const { rig } = body;
      assert.ok(rig.type === "rig");
      const standing = initialFrames(body);
      const rest = initialFrames({ ...body, start: {
        in: { type: "world" }, place: { position: ORIGIN, rotation: rotatedBy("x", 0) },
      } });
      const leg = distanceOf(rest(null).position, rest("leftSole").position);
      const height = rest("abdomen").position.z;
      const ankle = rest("leftFoot").position;
      const toes = rest("leftToes").position;
      // Pitch the foot 70 degrees, with the toes bent back to horizontal.
      // The ankle must clear the ground by the vertical projection of the foot.
      const pitch = 70;
      const drop = (ankle.y - toes.y) * M.cos(M.radians(pitch)) +
        (toes.z - ankle.z) * M.sin(M.radians(pitch));
      const lift = M.degrees(M.asin((drop - height) / (rest("leftUpperLeg").position.y - ankle.y)));
      const sweep = (angle: number, z: number) => {
        const values = ["left", "right"].flatMap(side => [
          { of: side + "UpperLeg", axis: "flexion", value: -angle },
          { of: side + "LowerLeg", axis: "flexion", value: 0 },
          { of: side + "Foot", axis: "flexion", value: 90 + angle - pitch },
          { of: side + "Toes", axis: "flexion", value: pitch },
        ]);
        for (const { of, value } of values) {
          const motion = rig.joints?.find(({ id }) => id === of)?.motion;
          assert.ok(motion?.type === "axes");
          const range = motion.axes.find(({ id }) => id === "flexion")?.range;
          assert.ok(range && range.least <= value && value <= range.most);
        }
        return initialFrames({ ...body, start: {
          in: { type: "world" }, place: { position: { x: 0, y: height, z }, rotation: rotatedBy("x", 90) }, values,
        } });
      };
      // A horizontal straight leg at the same foot pitch drives the pads through the floor.
      assert.ok(sweep(0, 0)("leftToePads").position.y < -0.001);
      const target = standing("leftToePads").position.z - 0.92 * leg;
      const placed = sweep(lift, target - sweep(lift, 0)("leftToePads").position.z);
      for (const site of sites) {
        const { position, rotation } = placed(site);
        assertNear(position.y, 0, site, 0.001);
        assertNear(Q.rotateVector(rotation, { ...ORIGIN, y: 1 }).y, -1, site, 1e-10);
        if (site.endsWith("ToePads")) {
          const from = standing(site).position;
          assertNear(position.x, from.x, site, 0.001);
          assertNear(position.z, from.z - 0.92 * leg, site, 0.001);
        }
      }
    }
  });

  test("keeps the seat through gathering and the feet through standing, with the cut scoped to the way", (): void => {
    const on = onPart("stool", "top");
    const input = { ...START, id: "sit", on, seconds: { lowers: 0.77, sits: 0.63 } };
    const full = AutoMovieMotionSeat.sit(input);
    const stopped = AutoMovieMotionSeat.sit({ ...input, until: at("start", 0.6) });
    const sit = supports(full);
    const cut = supports(stopped);
    assert.deepEqual(cut.way.until, at("start", 0.6));
    assert.deepEqual(cut.way.statements, sit.way.statements);
    assert.deepEqual(cut.beats, sit.beats);
    assert.ok(!full.statements.some(({ id }) => id === "footing"));
    const footing = stopped.statements.find(({ id }) => id === "footing");
    assert.ok(footing?.type === "group");
    const begin = footing.statements.find(({ id }) => id === "begin");
    assert.ok(begin?.type === "instant");
    assert.deepEqual(begin.bounds, [{ after: at("start", 0.6), least: 0, most: 0 }]);
    const held = readSupports(footing, "actor");
    assert.deepEqual(held.way.until, at("@Passage/sits"));
    assert.deepEqual(held.sites("contact"), FEET);
    assert.deepEqual(sit.sites("lowers"), FEET);
    assert.deepEqual(sit.sites("sits"), [...FEET, "seat"]);
    const rise = supports(AutoMovieMotionSeat.rise({
      ...START, id: "rise", on, from: at("sit/end"), seconds: { gathers: 0.35, rises: 0.3, stands: 0.35 }, gatherLean: 0.35, riseLean: 0.1,
    }));
    assert.deepEqual(rise.sites("begin"), sit.sites("sits"));
    assert.deepEqual(rise.sites("gathers"), FEET);
    assert.deepEqual(rise.sites("rises"), FEET);
    assert.deepEqual(rise.sites("stands"), FEET);
    assert.deepEqual(["gathers", "rises", "stands"].map(rise.delay), [0.35, 0.3, 0.35]);
    const bends = rise.way.statements.flatMap((goal) => {
      if (goal.type !== "goal" || goal.aim.type !== "measure" || goal.aim.measure.type !== "coordinate")
        return [];
      assert.deepEqual(goal.when, { type: "moment", at: at("@Passage/stands") });
      assert.deepEqual(goal.aim.within, { least: 0, most: 0 });
      return [goal.aim.measure.coordinate];
    });
    assert.deepEqual(bends, ["leftLowerLeg", "rightLowerLeg"].map((of) => ({ body: "actor", of, axis: "flexion" })));
  });

  test("the chest of a sitter is ahead of the seat by the stated share of a leg", (): void => {
    const tabled = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.9 }, { at: 1, value: 0.5 }] };
    const { way, delay } = supports(AutoMovieMotionSeat.sit({ ...START, id: "sit", on: onPart("stool", "top"), seconds: { lowers: tabled, sits: 0.63 }, leans: 0.08 }));
    assert.deepEqual(delay("lowers"), tabled);
    const ahead = way.statements.flatMap((goal) =>
      goal.type === "goal" && goal.when.type === "moment" && goal.when.at.type === "instant" && goal.when.at.id === "@Passage/sits" &&
      goal.aim.type === "frame" && goal.aim.frame.type === "body" && goal.aim.frame.frame === "chest" ? [goal.aim.hold?.z] : []);
    assert.deepEqual(ahead, [{ type: "held", value: limbsOf("actor").leg(0.08) }]);
  });
});

/** The declared supports of a body that is never without two of them. */
function supports(group: IAutoMovieStagingGroup): readSupports.ISupports {
  const read: readSupports.ISupports = readSupports(group, START.body);
  for (const beat of read.beats)
    assert.ok(new Set(read.sites(beat)).size >= 2, `${group.id}/${beat}`);
  return read;
}
