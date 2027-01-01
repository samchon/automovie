import type { IAutoMovieStagingScalar } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { answersOf } from "../../../internal/test/staging/answersOf";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

const START = { from: STAGE_START, body: "a", notices: 0.2 } as const;
const GROUND_TOP = onPart("ground", "top");
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

function legShare(value: IAutoMovieStagingScalar | undefined): number {
  assert.ok(typeof value === "object" && "type" in value && value.type === "length",
    "the displacement must be a fixed leg length, even where a curve is allowed");
  assert.deepEqual(value.from, onPart("a"));
  assert.deepEqual(value.to, onPart("a", "leftSole"));
  return numberOf(value.share);
}

describe("Reactions: give, stagger, and fall", (): void => {
  const reach = {
    type: "reach", frame: worldAt(ORIGIN), to: worldAt({ x: 2, y: 0, z: 0 }),
    distance: 1, seconds: 0.35, power: 1,
  } as const;
  const recoveries = [
    ["seconds", "flinch", { recovers: 0.55 }, 0.55],
    ["immediate return", "flinch", { recovers: 0 }, 0],
    ["omitted duration", "flinch", {}, 0.4],
    ["named cue", "flinch", { recovers: at("cue") }, null],
    ["distance", "flinch", { recovers: reach }, reach],
    ["no hand sign", "pulled", { recovers: at("cue") }, null],
  ] as const;
  for (const [name, how, timing, duration] of recoveries) {
    test(`give keeps recovery on one clock with ${name}`, (): void => {
      const reaction = assertCutDeclaration(AutoMovieMotionReaction.give, {
        ...START, id: "reacts", how, way: { x: 0, z: -1 },
        share: 0.8, chestAngle: 5, side: "right", rises: 0.3, holds: 0.2, ...timing,
      });
      const stands = findStatement(reaction, "way/goes/stands", "instant");
      const leaves = at("@Passage/leaves");
      if (duration === 0) assert.deepEqual(stands.bounds, [{ after: leaves, least: 0, most: 0 }]);
      else assert.deepEqual(stands.bounds, duration === null
        ? [{ after: leaves, least: 0 }, { after: at("cue"), least: 0, most: 0 }]
        : [{ after: leaves, least: 0, prefers: duration, ...(name === "distance" ? { exactZero: true } : {}) }]);
      if (how === "pulled") {
        const way = reaction.statements.find(({ id }) => id === "way");
        assert.ok(way?.type === "group" && way.statements.every(({ id }) => id !== "hands"));
        return;
      }
      for (const path of ["end", "way/strokes/way/returns0/arrival", "way/strokes/way/returns1/arrival"]) {
        const arrival = findStatement(reaction, `way/hands/${path}`, "instant");
        assert.deepEqual(arrival.bounds?.at(-1), { after: at("@Reaction/goes/stands"), least: 0, most: 0 }, path);
        assert.ok(arrival.bounds?.every((bound) => bound.prefers === undefined), path);
      }
    });
  }

  test("who gives way keeps both feet", (): void => {
    const goes = findStatement(AutoMovieMotionReaction.give({
      ...START, id: "flinches", how: "flinch", way: { x: 0, z: -1 }, share: 0.8, chestAngle: 5, side: "right", rises: 0.3, holds: 0.2,
    }), "way/goes", "group");
    const { beats, sites } = readSupports(goes, "a");
    assert.deepEqual(beats, ["begin", "still", "given", "leaves", "stands", "end"]);
    assert.deepEqual(beats.map(sites), beats.map(() => FEET));
    // An implicit approach may start before the previous beat. Both the hip shift
    // and chest lean must stop at given and wait for leaves before recovering.
    for (const [index, from] of [[1, "still"], [2, "given"], [3, "leaves"]] as const)
      for (const frame of ["root", "named0"]) {
        const goal = findStatement(goes, `way/${frame}At${index}`, "goal");
        assert.deepEqual(goal.approach, { from: at("@Passage/" + from), omitAtArrival: true });
      }
  });

  test("giving way uses the authored stand and changes each duration independently", () => {
    const stood = at("before");
    const custom = { lean: 9, goes: 0.1, times: [0.42, 0.31, 0.56] } as const;
    for (const [how, rise, hold, recovery] of [
      ["duck", 0.3, 0.4, 0.35], ["brace", 0.3, 0.6, 0.6], ["rocked", 0.35, 0.05, 1.1],
      [custom, 0.42, 0.31, 0.56],
    ] as const) {
      for (const [timing, expected] of [
        [{}, [rise, hold, recovery]],
        [{ rises: 0.47 }, [0.47, hold, recovery]],
        [{ holds: 0.27 }, [rise, 0.27, recovery]],
        [{ recovers: 0.66 }, [rise, hold, 0.66]],
      ] as const) {
        const reaction = AutoMovieMotionReaction.give({
          ...START, id: "gives", how, stood, way: { x: 1, z: 0 }, side: "left", share: 1, chestAngle: 3,
          ...timing,
        });
        const course = findStatement(reaction, "way/goes", "group");
        const { delay, way } = readSupports(course, "a");
        assert.deepEqual(["given", "leaves", "stands"].map(delay), expected);
        const contacts = way.statements.filter((item) => item.type === "relation");
        assert.deepEqual(contacts.map(({ a }) => a), FEET.map((part) => facing(held(onPart("a", part), stood))));
      }
    }
  });

  test("giving way scales the hip shift, sink and signed lean together without scaling the angular allowance", () => {
    const how = { lean: 16, goes: 0.25, sinks: 0.125, times: [0.3, 0.2, 0.5] } as const;
    for (const [way, share, chestAngle, shift, angles] of [
      [{ x: 1, z: 0 }, 1, 3, [0.25, -0.125, 0], [0, -16]],
      [{ x: 1, z: 0 }, 0.5, 3, [0.125, -0.0625, 0], [0, -8]],
      [{ x: 0, z: -1 }, 0.5, 3, [0, -0.0625, -0.125], [-8, 0]],
      [{ x: 0, z: -1 }, 0.5, 6, [0, -0.0625, -0.125], [-8, 0]],
    ] as const) {
      const group = AutoMovieMotionReaction.give({ ...START, id: "gives", how, side: "left", way, share, chestAngle });
      const { frame } = courseGoals(findStatement(group, "way/goes", "group"), "a");
      for (const name of ["given", "leaves", "stands"]) {
        const chest = frame(name, "chest");
        assert.equal(chest.tolerance?.angle, chestAngle);
        const { turnX, turnZ } = chest.hold ?? {};
        assert.ok(turnX?.type === "held" && turnZ?.type === "held");
        assert.ok(numberOf(turnX.value) === (name === "stands" ? 0 : angles[0]));
        assert.ok(numberOf(turnZ.value) === (name === "stands" ? 0 : angles[1]));
        const hips = frame(name).hold;
        for (const [index, axis] of (["x", "y", "z"] as const).entries()) {
          const direction = hips?.[axis];
          assert.ok(direction?.type === "held");
          if (name === "stands") assert.equal(direction.value, 0);
          else assert.ok(legShare(direction.value) === shift[index], axis);
        }
      }
    }
  });

  test("the stagger tips from the standing mass by a share of the first catch alone", () => {
    const stood = at("before");
    const tipped = (tipShare: number, second: number) => {
      const group = AutoMovieMotionReaction.stagger({
        ...START, id: "tips", stood, way: { x: -1, z: 0 },
        steps: [{ side: "right", goes: 0.5, until: null }, { side: "left", goes: second, until: null }], opening: { left: "caught0", right: "tipped" },
        tips: 0.25, swings: 0.2, settles: 0.4, tipShare, lift: 0.0625,
      });
      const { aim } = findStatement(group, "way/named0At1", "goal");
      assert.ok(aim.type === "frame" && aim.in.type === "offset");
      assert.deepEqual(aim.frame, { type: "mass", bodies: ["a"] });
      assert.deepEqual(aim.in.from, held(aim.frame, stood));
      assert.equal(legShare(aim.in.shift?.z), 0);
      const { frame } = courseGoals(group, "a");
      const { x, y } = frame("lifts0", "rightSole").hold ?? {};
      assert.ok(x?.type === "held" && y?.type === "held");
      assert.deepEqual([legShare(x.value), legShare(y.value)], [-0.25, 0.0625]);
      return legShare(aim.in.shift?.x);
    };
    assert.equal(tipped(0.25, 0.75), -0.125);
    assert.equal(tipped(0.5, 0.75), -0.25);
    assert.equal(tipped(0.5, 1), -0.25);
  });

  test("a drawn quantity of a reaction has one name wherever the act uses it", (): void => {
    const way = { x: drawnAbout(0.6), z: drawnAbout(-0.8) };
    assert.deepEqual(sharedDraws(AutoMovieMotionReaction.give({
      ...START, id: "gives", way, side: "left", share: drawnAbout(0.5), chestAngle: drawnAbout(3),
      how: { lean: drawnAbout(16), goes: drawnAbout(0.25), sinks: drawnAbout(0.125), bends: { "neck.flexion": drawnAbout(8) }, times: [0.3, 0.2, 0.5] },
    })), new Map([
      [0.6, "@Reaction/way.x"], [-0.8, "@Reaction/way.z"], [0.5, "@Reaction/strength"], [3, "@Reaction/chestAngle"],
      [16, "@Reaction/lean"], [0.25, "@Reaction/goes"], [0.125, "@Reaction/sinks"], [8, "@Reaction/shown0"],
    ]));
    // Both ground axes of every place read one push, one step and one share, so nothing leaves the way of the push.
    assert.deepEqual(sharedDraws(AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way,
      steps: [{ side: "right", goes: drawnAbout(0.35), until: null }, { side: "left", goes: drawnAbout(0.45), until: null }],
      opening: { left: "caught0", right: "tipped" },
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: drawnAbout(0.3), lift: drawnAbout(0.06),
    })), new Map([
      [0.6, "@Passage/way.x"], [-0.8, "@Passage/way.z"], [0.35, "@Passage/catch0"], [0.45, "@Passage/catch1"],
      [0.3, "@Passage/tipShare"], [0.06, "@Passage/lift"],
    ]));
    assert.deepEqual(sharedDraws(AutoMovieMotionReaction.fall({
      ...START, id: "falls", ground: GROUND_TOP, onto: "back", seated: 0.5, rolls: 0.4, supine: 0.3, rollLean: -45, seat: drawnAbout(-0.54),
    })), new Map([[-0.54, "@Passage/seat"]]));
    assert.deepEqual(sharedDraws(AutoMovieMotionReaction.fall({
      ...START, id: "falls", ground: GROUND_TOP, onto: "front", kneels: 0.5, braced: 0.4, prone: 0.6, kneelLean: 30, braceLean: 70,
      kneelHip: drawnAbout(100), braceElbow: drawnAbout(28), kneeAhead: drawnAbout(0.2), palmOut: drawnAbout(0.22), palmAhead: drawnAbout(0.55),
    })), new Map([
      [100, "@Passage/kneelHip"], [28, "@Passage/braceElbow"], [0.2, "@Passage/kneeAhead"], [0.22, "@Passage/palmOut"], [0.55, "@Passage/palmAhead"],
    ]));
  });

  test("a stagger keeps a foot on the ground as long as its release says, even through its own step", (): void => {
    const stagger = AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way: { x: 0, z: -1 },
      steps: [{ side: "right", goes: 0.35, until: null }], opening: { left: null, right: null },
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    });
    const { sites, way } = readSupports(stagger, "a");
    // The step contradicts this release, and the staging still says both, so that the compiler can tell.
    assert.deepEqual(sites("lifts0"), FEET);
    assert.deepEqual(sites("caught0"), ["leftHeel", "leftToePads", "rightHeel", "rightSole", "rightToePads"]);

    // Contacts share one rank and one weight, so each contact of the right foot misses a part of the step.
    const { played, errors } = drawActs({ bodies: [placeStrider("a")], statements: [stagger] });
    const start = played.pose("a", 0);
    const step = 0.35 * distanceOf(start(null).position, start("leftSole").position);
    // The staging puts its moment `start` before the act.
    const inside = `$.statements[1].statements[${stagger.statements.indexOf(way)}]`;
    const contacts = (["rightHeel", "rightToePads", "rightSole"] as const).map((part) => {
      const index = way.statements.findIndex((one) =>
        one.type === "relation" && one.b.type === "offset" && one.b.from.type === "body" && one.b.from.frame === part);
      assert.ok(index >= 0, part);
      return { part, path: `${inside}.statements[${index}]`, id: `staggers/way/${way.statements[index]!.id}` };
    });
    const missed = errors.filter(({ path, reason }) =>
      path.startsWith(inside) && reason.startsWith("The relation ") && / m(?: are missing)?\./.test(reason));
    assert.deepEqual(missed.map(({ kind, severity, path }) => [kind, severity, path]),
      contacts.map(({ path }) => ["missed", "error", path]), JSON.stringify(errors.map(({ path, reason }) => [path, reason])));

    const [heel, , sole] = contacts.map(({ part, id }, index) => {
      assert.ok(missed[index]!.reason.startsWith(`The relation ${id} `), missed[index]!.reason);
      const place = start(part).position.z - (part === "rightSole" ? step : 0);
      const gaps = answersOf(played, id).flatMap(({ part: axis, worst, outcome }) => {
        if (axis !== "z" || (outcome.type !== "nearest" && outcome.type !== "impossible")) return [];
        assert.ok(worst !== null && outcome.remains.unit === "m", id);
        assertNear(outcome.remains.value, Math.abs(played.frame("a", part, worst).position.z - place), `${id} at ${worst}`);
        return [outcome.remains.value];
      });
      assert.ok(gaps.length > 0, id);
      return Math.max(...gaps);
    });
    // Heel and sole are fixed on one link. A turn of the foot parts their ways by twice their distance at most.
    const between = distanceOf(start("rightHeel").position, start("rightSole").position);
    assert.ok(heel! + sole! >= step - 2 * between, JSON.stringify({ heel, sole, step, between }));
  });

  test.each([8, 16, 30, 300])("a stagger reads each of %i step sides once even on consecutive hops", (count): void => {
    let reads = 0, targets = 0;
    const step = (index: number): AutoMovieMotionReaction.IStep => {
      // The feet go left, right, right. A sole leaves with the catch before the next step of its own foot.
      const next = index + [3, 1, 2][index % 3]!;
      return {
        get side() {
          ++reads;
          return index % 3 === 0 ? "left" as const : "right" as const;
        },
        get goes() { ++targets; return 0.01 * (index + 1); },
        until: next < count ? `caught${next - 1}` : null,
      };
    };
    const reaction = AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way: { x: 0, z: -1 },
      steps: [step(0), ...Array.from({ length: count - 1 }, (_, i) => step(i + 1))], opening: { left: "tipped", right: "caught0" },
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    });
    assert.equal(reads, count);
    assert.equal(targets, count);
    const { beats, sites } = readSupports(reaction, "a");
    assert.equal(beats.length, 2 * count + 5);
    assert.deepEqual(sites("lifts2"), ["leftSole"]);
    const repeated = findStatement(reaction, "way/named0At6", "goal");
    assert.ok(repeated.aim.type === "frame");
    assert.deepEqual(repeated.aim.frame, onPart("a", "rightSole"));
    assert.deepEqual(repeated.approach?.from, at("@Passage/caught1"));
    const landing = findStatement(reaction, "way/named1At5", "goal");
    assert.ok(landing.aim.type === "frame");
    assert.deepEqual(landing.aim.frame, onPart("a", "rightSole"));
    assert.ok(landing.aim.hold);
    const { y, z } = landing.aim.hold;
    const leg = (share: unknown) => ({
      type: "length", from: { type: "body", body: "a" }, to: { type: "body", body: "a", frame: "leftSole" }, share,
    });
    assert.deepEqual(y, { type: "held", value: leg(0) });
    assert.deepEqual(z, { type: "held", value: leg({ type: "sum", terms: [{ value: -1, factor: 0.02 }] }) });
    assert.deepEqual(sites("caught" + (count - 1)), ["leftSole", "rightSole"]);
  });

  test("who staggers catches each step with the foot that has left the ground", (): void => {
    const { beats, sites, delay, way } = readSupports(AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way: { x: 0, z: -1 },
      steps: [{ side: "right", goes: 0.35, until: null }, { side: "left", goes: 0.45, until: null }], opening: { left: "caught0", right: "tipped" },
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands", "end"]);
    for (const [side, id, release] of [["right", "named0At2", "tipped"], ["left", "named0At4", "caught0"]] as const) {
      const goal = findStatement(way, id, "goal");
      assert.ok(goal.aim.type === "frame");
      assert.deepEqual(goal.aim.frame, onPart("a", side + "Sole"));
      assert.deepEqual(goal.approach?.from, at("@Passage/" + release));
    }
    const [left, right, both] = [["leftHeel", "leftToePads"], ["rightSole"], ["leftSole", "rightSole"]];
    assert.deepEqual(beats.map(sites), [FEET, FEET, left, left, right, right, both, both, both]);
    assert.deepEqual(["still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands"].map(delay), [0.2, 0.25, 0.2, 0.2, 0.2, 0.2, 0.4]);
  });

  test("repeating a catch immediately releases that sole and leaves the other pads planted", () => {
    const body = { id: "a", names: { rightSole: "shoe", leftSole: "boot" } };
    const step = (side: "left" | "right") => assertCutDeclaration(AutoMovieMotionReaction.stagger, {
      ...START, id: "stumble", body, way: { x: 0, z: -1 },
      steps: [{ side: "right", goes: 0.35, until: side === "right" ? "caught0" : null }, { side, goes: 0.45, until: null }],
      opening: { left: side === "left" ? "caught0" : null, right: "tipped" },
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    });
    const repeat = readSupports(step("right"), "a");
    const alternate = readSupports(step("left"), "a");
    assert.deepEqual(repeat.beats, alternate.beats);
    assert.deepEqual(repeat.beats.map(repeat.delay), alternate.beats.map(alternate.delay));
    for (const beat of ["caught0", "lifts1"]) {
      assert.deepEqual(repeat.sites(beat), ["leftHeel", "leftToePads"]);
      assert.deepEqual(alternate.sites(beat), ["shoe"]);
    }
    assert.deepEqual(repeat.sites("end"), ["leftHeel", "leftToePads", "shoe"]);
    assert.deepEqual(alternate.sites("end"), ["boot", "shoe"]);
    for (const [course, part] of [[repeat, "shoe"], [alternate, "boot"]] as const) {
      const second = findStatement(course.way, "named0At4", "goal");
      assert.ok(second.aim.type === "frame");
      assert.deepEqual(second.aim.frame, onPart("a", part));
      assert.deepEqual(second.approach?.from, at("@Passage/caught0"));
    }
  });

  test("a fall onto the back lays down the seat, the lower back and the upper back in turn", (): void => {
    const { beats, sites, delay } = readSupports(assertCutDeclaration(AutoMovieMotionReaction.fall, {
      ...START, id: "falls", ground: GROUND_TOP, onto: "back", seated: 0.5, rolls: 0.4, supine: 0.3, rollLean: -45, seat: -0.54,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "seated", "rolls", "supine", "end"]);
    const lain = ["headBack", "leftHeel", "leftToePads", "lowerBack", "rightHeel", "rightToePads", "seat", "upperBack"];
    assert.deepEqual(beats.map(sites), [FEET, FEET, [...FEET, "seat"], ["leftHeel", "leftToePads", "lowerBack", "rightHeel", "rightToePads", "seat"], lain, lain]);
    assert.deepEqual(["still", "seated", "rolls", "supine"].map(delay), [0.2, 0.5, 0.4, 0.3]);
  });

  test("a back fall keeps the stated seat throughout the roll and changes the intermediate lean alone", () => {
    for (const [seat, rollLean] of [[-0.5, -40], [-0.625, -40], [-0.625, -55]] as const) {
      const group = AutoMovieMotionReaction.fall({
        ...START, id: "falls", ground: GROUND_TOP, onto: "back", seated: 0.5, rolls: 0.4, supine: 0.3, seat, rollLean,
      });
      const { frame } = courseGoals(group, "a");
      for (const [name, angle] of [["seated", -13], ["rolls", rollLean], ["supine", -90]] as const) {
        const z = frame(name).hold?.z;
        assert.ok(z?.type === "held");
        assert.equal(legShare(z.value), seat);
        assert.deepEqual(frame(name, "chest").hold?.turnX, { type: "held", value: angle });
      }
    }
  });

  test("front fall bends belong to their own beat and the palms spread to opposite sides", () => {
    for (const [kneelLean, kneelHip, braceLean, braceElbow, kneeAhead, palmOut] of [
      [26, 93, 65, 28, 0.2, 0.22], [32, 105, 73, 37, 0.24, 0.18],
    ] as const) {
      const group = AutoMovieMotionReaction.fall({
        ...START, id: "falls", ground: GROUND_TOP, onto: "front", kneels: 0.5, braced: 0.4, prone: 0.6,
        kneelLean, kneelHip, braceLean, braceElbow, kneeAhead, palmOut, palmAhead: 0.55,
      });
      const goals = courseGoals(group, "a");
      for (const [beat, lean, joint, bend] of [["kneels", kneelLean, "UpperLeg", kneelHip], ["braced", braceLean, "LowerArm", braceElbow]] as const) {
        assert.deepEqual(goals.frame(beat, "chest").hold?.turnX, { type: "held", value: lean });
        const flexions = goals.at(beat).flatMap(({ aim }) => {
          if (aim.type !== "measure" || aim.measure.type !== "coordinate") return [];
          assert.deepEqual(aim.within, { least: bend, most: bend });
          return [aim.measure.coordinate];
        });
        assert.deepEqual(flexions, ["left", "right"].map((side) => ({ body: "a", of: side + joint, axis: "flexion" })));
      }
      const contacts = readSupports(group, "a").way.statements.filter((one) => one.type === "relation");
      for (const side of ["left", "right"]) {
        const shift = (part: string) => {
          const matches = contacts.filter(({ b }) => b.type === "offset" && b.from.type === "body" && b.from.frame === side + part);
          assert.equal(matches.length, 1);
          const { a } = matches[0]!;
          assert.ok(a.type === "offset" && a.shift);
          assert.deepEqual(a.from, GROUND_TOP);
          return a.shift;
        };
        assert.equal(legShare(shift("Knee").z), kneeAhead);
        assert.equal(legShare(shift("Palm").x), side === "left" ? palmOut : -palmOut);
      }
    }
  });

  test("changing the palm reach affects both braces without moving the knees or retiming the fall", () => {
    const front = (palmAhead: number) => readSupports(assertCutDeclaration(AutoMovieMotionReaction.fall, {
      ...START, id: "falls", ground: GROUND_TOP, onto: "front",
      kneels: 0.5, braced: 0.4, prone: 0.6, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
      kneeAhead: 0.2, palmOut: 0.22, palmAhead,
    }), "a");
    const braces = (distance: number) => {
      const course = front(distance);
      const palms: string[] = [];
      const rest = course.way.statements.filter((one) => {
        if (one.type !== "relation" || one.b.type !== "offset" || one.b.from.type !== "body") return true;
        const part = one.b.from.frame;
        if (!part?.endsWith("Palm")) return true;
        palms.push(part);
        assert.ok(one.a.type === "offset");
        assert.deepEqual(one.a.from, GROUND_TOP);
        assert.deepEqual(one.a.shift?.z, { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: distance });
        assert.deepEqual(one.during, { type: "interval", from: at("@Passage/braced"), to: null });
        assert.deepEqual(one.begin?.approach?.from, at("@Passage/kneels"));
        return false;
      });
      assert.deepEqual(palms.sort(), ["leftPalm", "rightPalm"]);
      return { rest, times: course.beats.map(course.delay), supports: course.beats.map(course.sites) };
    };
    assert.deepEqual(braces(0.41), braces(0.55));
  });

  test("a fall onto the front goes over the knees and the palms", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionReaction.fall({
      ...START, id: "falls", ground: GROUND_TOP, onto: "front",
      kneels: 0.5, braced: 0.4, prone: 0.6, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
      kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "kneels", "braced", "prone", "end"]);
    const palms = ["leftPalm", "leftToePads", "rightPalm", "rightToePads"];
    const lain = ["abdomen", ...palms, "sternum"];
    assert.deepEqual(beats.map(sites), [FEET, ["leftToePads", "rightToePads"], ["leftKnee", "leftToePads", "rightKnee", "rightToePads"], palms, lain, lain]);
    assert.deepEqual(["still", "kneels", "braced", "prone"].map(delay), [0.2, 0.5, 0.4, 0.6]);
  });
});
