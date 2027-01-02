import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

const START = { body: "actor", from: at("start") };
const GROUND = onPart("ground", "top");
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const byName = (a: string, b: string): number => a === b ? 0 : a < b ? -1 : 1;

describe("Declared supports during changes of stance", (): void => {
  for (const side of ["left", "right"] as const) {
    test(`transfers from the ${side} knee to the other foot without a gap`, (): void => {
      const other = side === "left" ? "right" : "left";
      for (const on of ["one", "both", "heels"] as const)
        for (const rises of [false, true])
          for (const hold of [0, 0.3]) {
            const { sites, beats } = supports(AutoMovieMotionKneel.kneel({
              ...START, ground: GROUND, id: "kneel", still: 0.3, side, on, leans: 0, form: AutoMovieMotionKneel.FORM, braced: true, rises,
              seconds: { ...AutoMovieMotionKneel.SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold },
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
        const standing = { ...START, ground: GROUND, side, form: AutoMovieMotionFloor.FORM, still: 0.3 };
        for (const custom of [false, true]) {
          const down = supports(AutoMovieMotionFloor.down({
            ...standing, id: "down", onto, until: at("up/begin"),
            ...(custom ? { seconds: { [last]: 1.1 } } : {}),
          }));
          const up = supports(AutoMovieMotionFloor.up({
            ...standing, id: "up", off: onto, from: at("down/end"), stood: START.from,
            ...(custom ? { seconds: { stands: 0.9 } } : {}),
          }));
          assert.deepEqual(down.beats.slice(custom ? -3 : -2), custom ? [last, "end", "timing0"] : [last, "end"]);
          assert.deepEqual(up.beats.slice(custom ? -3 : -2), custom ? ["stands", "end", "timing0"] : ["stands", "end"]);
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
          if (onto === "hands" || onto === "front" || onto === "fours") {
            const other = side === "left" ? "right" : "left";
            const palms = ["leftPalm", "rightPalm"];
            const toes = ["leftToePads", "rightToePads"];
            if (onto === "front") assert.deepEqual(up.sites("prone"), [...palms, ...toes].sort(byName));
            const held = [...palms, `${side}ToePads`];
            if (onto === "fours") held.push(`${side}Knee`);
            for (const beat of [onto === "fours" ? "fours" : "plank", "follows"])
              assert.deepEqual(up.sites(beat), held.sort(byName), `${onto} at ${beat}`);
            for (const beat of ["stepped", "steps"])
              assert.deepEqual(up.sites(beat), [...palms, `${other}ToePads`].sort(byName), `${onto} at ${beat}`);
            if (onto === "fours") assert.deepEqual(up.sites("tips"), [...palms, ...toes].sort(byName));
            assert.deepEqual(up.sites("folds"), toes);
            assert.deepEqual(up.sites("stands"), FEET);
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
        ...START, id: "downStill", onto: "seat", ground: GROUND, side, form: AutoMovieMotionFloor.FORM, still: tabled, seconds: { seated: tabled },
      }));
      assert.deepEqual(downCustomStill.delay("seated"), tabled);
      const upCustomStill = supports(AutoMovieMotionFloor.up({
        ...START, id: "upStill", off: "seat", ground: GROUND, side, form: AutoMovieMotionFloor.FORM, from: at("downStill/end"), stood: START.from, still: tabled,
      }));
      assert.deepEqual(downCustomStill.delay("still"), tabled);
      assert.deepEqual(upCustomStill.delay("seated"), tabled);
    });
  }

  test("the same authored toe position bears the descent and the return", () => {
    type IDown = AutoMovieMotionFloor.IDown;
    expectTypeOf<Omit<IDown, "ground">>().not.toExtend<IDown>();
    expectTypeOf<Omit<IDown, "side">>().not.toExtend<IDown>();
    expectTypeOf<Omit<IDown, "form">>().not.toExtend<IDown>();
    const stance = { ...START, ground: GROUND, side: "right", form: { ...AutoMovieMotionFloor.FORM, back: -0.83 }, still: 0.3 } as const;
    const down = supports(AutoMovieMotionFloor.down({ ...stance, id: "down", onto: "front" }));
    const up = supports(AutoMovieMotionFloor.up({ ...stance, id: "up", off: "front", from: at("down/end"), stood: START.from }));
    const expected = { type: "length", from: onPart("actor"), to: onPart("actor", "leftSole"), share: -0.83 };
    assert.deepEqual(limbsOf(START.body).leg(-0.83), expected);
    for (const act of [down, up]) {
      const shifts = act.way.statements.flatMap((one) => {
        if (one.type !== "relation" || one.b.type !== "offset" || one.b.from.type !== "body" ||
            !one.b.from.frame?.endsWith("ToePads") || one.a.type !== "carried") return [];
        const { to } = one.a;
        assert.ok(to.type === "aligned" && to.place.type === "held" && to.place.frame.type === "offset");
        return [to.place.frame.shift?.z];
      });
      assert.deepEqual(shifts, [expected, expected]);
    }
  });

  test("a drawn form of a way down or up is one for all the supports and joints that follow it", (): void => {
    const form: AutoMovieMotionFloor.IDown["form"] = {
      reach: drawnAbout(0.54), palms: drawnAbout(0.24), back: drawnAbout(-0.92), shank: drawnAbout(-0.53), seat: drawnAbout(-0.55), elbow: drawnAbout(5),
    };
    const stance = { ...START, ground: GROUND, side: "right", form, still: 0.3 } as const;
    const [reach, palms, back, shank, seat, elbow] = [
      [0.54, "@Passage/form.reach"], [0.24, "@Passage/form.palms"], [-0.92, "@Passage/form.back"],
      [-0.53, "@Passage/form.shank"], [-0.55, "@Passage/form.seat"], [5, "@Passage/form.elbow"],
    ] as const;
    for (const [onto, used] of [["front", [reach, palms, back, elbow]], ["fours", [reach, shank, elbow]], ["seat", [seat, elbow]]] as const) {
      const names = new Map<number, string>(used);
      assert.deepEqual(sharedDraws(AutoMovieMotionFloor.down({ ...stance, id: "down", onto })), names, onto);
      assert.deepEqual(sharedDraws(AutoMovieMotionFloor.up({ ...stance, id: "up", off: onto, from: at("down/end"), stood: START.from })), names, onto);
    }
  });

  test("an arm swings or hangs at the beats at which its palm does not bear, and is left to the palm at the others", (): void => {
    const stance = { ...START, ground: GROUND, side: "right", form: AutoMovieMotionFloor.FORM, still: 0.3 } as const;
    const swings = (group: IAutoMovieStagingGroup) => {
      const { at: goalsAt } = courseGoals(group, "actor");
      return Object.fromEntries(supports(group).beats.flatMap((beat) => {
        const arms = goalsAt(beat).flatMap(({ aim }) =>
          aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.axis === "x" &&
          aim.measure.coordinate.of.endsWith("UpperArm") ? [[aim.measure.coordinate.of, aim.within]] : []);
        return arms.length === 0 ? [] : [[beat, arms]];
      }));
    };
    const both = (degrees: number) => ["leftUpperArm", "rightUpperArm"].map((of) => [of, { least: degrees, most: degrees }]);
    // Both palms are behind the body at `props` and `seated`, and on the ground from `folds` on.
    assert.deepEqual(swings(AutoMovieMotionFloor.down({ ...stance, id: "down", onto: "back" })), { crouches: both(30), rolls: both(30), supine: both(0) });
    assert.deepEqual(swings(AutoMovieMotionFloor.up({ ...stance, id: "up", off: "back", from: at("down/end"), stood: START.from })),
      { rolls: both(30), crouches: both(30), stands: both(0) });
    assert.deepEqual(swings(AutoMovieMotionFloor.down({ ...stance, id: "down", onto: "hands" })), {});
    assert.deepEqual(swings(AutoMovieMotionFloor.up({ ...stance, id: "up", off: "hands", from: at("down/end"), stood: START.from })), { stands: both(0) });
  });

  test("the prone handover keeps the trunk and both stated toe offsets on the ground", () => {
    const stance = { ...START, ground: GROUND, side: "right", form: AutoMovieMotionFloor.FORM, still: 0.3 } as const;
    const down = supports(AutoMovieMotionFloor.down({ ...stance, id: "down", onto: "front" }));
    const up = supports(AutoMovieMotionFloor.up({ ...stance, id: "up", off: "front", from: at("down/end"), stood: START.from }));
    const sites = ["abdomen", "leftToePads", "rightToePads", "sternum"];
    for (const [act, beat] of [[down, "prone"], [up, "begin"]] as const) {
      assert.deepEqual(act.sites(beat), sites);
      const pads = act.way.statements.flatMap((one) => {
        if (one.type !== "relation" || one.b.type !== "offset" || one.b.from.type !== "body" ||
            !one.b.from.frame?.endsWith("ToePads") || one.a.type !== "carried") return [];
        const { to } = one.a;
        assert.ok(to.type === "aligned" && to.place.type === "held" && to.place.frame.type === "offset");
        assert.deepEqual(to.place.frame.shift?.z, limbsOf(START.body).leg(-0.92));
        assert.deepEqual(to.place.frame.shift?.z, { type: "length", from: onPart("actor"), to: onPart("actor", "leftSole"), share: -0.92 });
        return [one.b.from.frame];
      });
      assert.deepEqual(pads.sort(byName), ["leftToePads", "rightToePads"]);
    }
  });

  test("keeps the seat through gathering and the feet through standing, with the cut scoped to the way", (): void => {
    const on = onPart("stool", "top");
    const input = { ...START, id: "sit", on, seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0 };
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

  const ahead = (share: number) => ({
    type: "held", value: { type: "length", from: onPart("actor"), to: onPart("actor", "leftSole"), share },
  });

  test("the rising chest changes from a seat reference to both feet, with an independent lean at each beat", () => {
    const on = onPart("stool", "top"), from = at("sit/end");
    // Both feet are read as the rise begins, whichever act sat the body down.
    const between = {
      type: "between",
      members: ["leftSole", "rightSole"].map((part) => ({ frame: facing(held(onPart("actor", part), at("@Passage/begin"))), weight: 0.5 })),
    };
    const duration = () => ({ type: "drawn", law: "even", mean: 0.4, deviation: 0.05, per: "occurrence" } as const);
    const seconds = { gathers: duration(), rises: duration(), stands: duration() };
    const rise = (gatherLean: number, riseLean: number) => {
      const group = AutoMovieMotionSeat.rise({ ...START, id: "rise", from, on, seconds, gatherLean, riseLean });
      const { frame } = courseGoals(group, "actor");
      const { way, delay } = supports(group);
      for (const [beat, reference, share] of [["gathers", on, gatherLean], ["rises", between, riseLean], ["stands", between, 0]] as const) {
        const chest = frame(beat, "chest");
        assert.deepEqual(chest.in, reference);
        assert.deepEqual(chest.hold?.z, ahead(share));
        assert.equal(delay(beat), seconds[beat]);
      }
      assert.deepEqual(frame("stands").in, between);
      return way.statements.filter((one) => one.type === "relation");
    };
    const contacts = rise(0.31, 0.12);
    assert.deepEqual(rise(0.24, 0.12), contacts);
    assert.deepEqual(rise(0.31, 0.08), contacts);
  });

  test("equal leans of a rise that are drawn stay two draws, one at each beat", () => {
    const gatherLean = drawnAbout(0.2), riseLean = drawnAbout(0.2);
    const { frame } = courseGoals(AutoMovieMotionSeat.rise({
      ...START, id: "rise", from: at("sit/end"), on: onPart("stool", "top"), seconds: { gathers: 0.35, rises: 0.3, stands: 0.35 }, gatherLean, riseLean,
    }), "actor");
    // Neither length binds its share to a name, so each place draws for itself.
    for (const [beat, lean] of [["gathers", gatherLean], ["rises", riseLean]] as const) {
      const z = frame(beat, "chest").hold?.z;
      assert.ok(z?.type === "held" && typeof z.value === "object" && "share" in z.value, beat);
      assert.equal(z.value.share, lean, beat);
    }
    assert.deepEqual(frame("stands", "chest").hold?.z, ahead(0));
  });

  test("a sitter comes down by one drawn share of the way to a seat that moves", () => {
    const on = onPart("cart", "top");
    const { way } = supports(AutoMovieMotionSeat.sit({
      ...START, id: "sit", on, seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.2, lowerShare: drawnAbout(0.4), leans: 0.08,
    }));
    const seat = way.statements.flatMap((goal) => goal.type === "goal" && goal.aim.type === "frame" &&
      goal.aim.frame.type === "body" && goal.aim.frame.frame === "seat" ? [goal.aim.in] : []);
    const share = { type: "shared", id: "@Passage/lowerShare", number: drawnAbout(0.4) };
    // The stand is held at the begin. The seat is not, so that part of the way goes along with the cart.
    assert.deepEqual(seat, [{
      type: "between",
      members: [
        { frame: held(onPart("actor", "seat"), at("@Passage/begin")), weight: { type: "sum", terms: [{ value: 1 }, { value: share, factor: -1 }] } },
        { frame: on, weight: share },
      ],
    }]);
    const rests = way.statements.flatMap((one) => one.type === "relation" && one.during.from.type === "instant" &&
      one.during.from.id === "@Passage/sits" ? [one.a] : []);
    assert.deepEqual(rests, [on]);
  });

  test("the chest of a sitter is ahead by the stated shares of a leg, and the seat is down by its own share at `lowers`", (): void => {
    const tabled = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.9 }, { at: 1, value: 0.5 }] };
    const { way, delay } = supports(AutoMovieMotionSeat.sit({ ...START, id: "sit", on: onPart("stool", "top"), seconds: { lowers: tabled, sits: 0.63 }, lowerLean: 0.2, lowerShare: 0.4, leans: 0.08 }));
    assert.deepEqual(delay("lowers"), tabled);
    const aims = (frame: string, beat: string) => way.statements.flatMap((goal) =>
      goal.type === "goal" && goal.when.type === "moment" && goal.when.at.type === "instant" && goal.when.at.id === `@Passage/${beat}` &&
      goal.aim.type === "frame" && goal.aim.frame.type === "body" && goal.aim.frame.frame === frame ? [goal.aim] : []);
    for (const [beat, share] of [["lowers", 0.2], ["sits", 0.08]] as const)
      assert.deepEqual(aims("chest", beat).map(({ hold }) => hold?.z), [ahead(share)], beat);
    const [lowered, ...others] = aims("seat", "lowers");
    assert.ok(lowered?.in?.type === "between" && others.length === 0);
    const [stood, seated] = lowered.in.members.map(({ weight }) => numberOf(weight));
    assertNear(stood!, 0.6, "share left of the way down");
    assertNear(seated!, 0.4, "share of the way down");
    // What is left of the way comes from the same draw as the share.
    const drawn = AutoMovieMotionSeat.sit({ ...START, id: "sit", on: onPart("stool", "top"), seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.2, lowerShare: drawnAbout(0.4), leans: 0.08 });
    assert.deepEqual(sharedDraws(drawn), new Map([[0.4, "@Passage/lowerShare"]]));
  });
});

/** The declared supports of a body that is never without two of them. */
function supports(group: IAutoMovieStagingGroup): readSupports.ISupports {
  const read: readSupports.ISupports = readSupports(group, START.body);
  for (const beat of read.beats)
    assert.ok(new Set(read.sites(beat)).size >= 2, `${group.id}/${beat}`);
  return read;
}
