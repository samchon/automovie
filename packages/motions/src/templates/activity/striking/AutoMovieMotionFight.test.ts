import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";

const STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};
const TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, lowers: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};
const START = { from: STAGE_START, body: "a", ground: onPart("ground", "top"), stance: STANCE } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

/** Both parts of a foot. */
const foot = (side: AutoMovieBodySide): readonly string[] => [`${side}Heel`, `${side}ToePads`];

describe("Blows by their names", (): void => {
  test.each(SIDES)("every blow carries its own chest turns and elbow bend from the %s lead", (lead) => {
    const sign = lead === "left" ? 1 : -1;
    for (const [name, blow] of Object.entries<AutoMovieMotionFight.IBlow>(AutoMovieMotionFight.BLOWS)) {
      const strike = AutoMovieMotionFight.strike({ ...START, id: name, lead, blow, timing: TIMING, against: null, speed: null });
      const way = findStatement(strike, "way", "group");
      const turns = way.statements.flatMap(({ id }) => {
        if (id !== "chestWinds" && id !== "chestComes") return [];
        const { aim, when, approach } = findStatement(strike, `way/${id}/way/arrives`, "goal");
        assert.ok(aim.type === "frame" && aim.in.type === "offset");
        assert.deepEqual(aim.frame, onPart("a", "chest"));
        assert.deepEqual(aim.hold?.turnY, { type: "held", value: 0 });
        // It turns from the beat before to its own, and holds nothing after that.
        assert.equal(when.type, "moment");
        assert.deepEqual(approach?.from, at("@Reach/begin"));
        assert.deepEqual(findStatement(strike, `way/${id}/arrival`, "instant").bounds?.at(-1),
          { after: at(id === "chestWinds" ? "@Fight/turn" : "@Fight/contact"), least: 0, most: 0 });
        const yaw = aim.in.by.rotation.turns?.[0];
        assert.ok(yaw?.axis === "y");
        return [numberOf(yaw.degrees) + 0];
      });
      assert.deepEqual(turns, (blow.chest ?? []).map((value) => value * sign + 0), name);
      if (blow.elbow === undefined) {
        assert.equal(way.statements.some(({ id }) => id === "elbowBends"), false, name);
        continue;
      }
      const side = blow.own === "lead" ? lead : otherOf(lead);
      const bend = findStatement(strike, "way/elbowBends/way/shows0", "goal");
      assert.equal(bend.when.type, "moment");
      assert.ok(bend.aim.type === "measure" && bend.aim.measure.type === "coordinate");
      assert.equal(bend.aim.measure.coordinate.of, `${side}LowerArm`, name);
      assert.deepEqual(bend.aim.within, { least: blow.elbow, most: blow.elbow }, name);
      assert.equal(bend.aim.tolerance, TIMING.elbowSpread, name);
    }
  });

  test.each(SIDES)("a switched jab from the %s lead stays on both feet after landing", (lead) => {
    const jab = AutoMovieMotionFight.strike({
      ...START, id: "jabs", lead, blow: { ...AutoMovieMotionFight.BLOWS.jab, switches: true },
      timing: TIMING, against: null, speed: null,
    });
    const { beats, sites } = readSupports(findStatement(jab, "goes", "group"), "a");
    assert.deepEqual(beats.slice(-6), ["hops", "swapped", "winds", "drives", "settles", "end"]);
    assert.deepEqual(sites("hops"), []);
    for (const beat of beats.slice(-5)) assert.deepEqual(sites(beat), ["leftSole", "rightSole"]);
  });

  test.each(SIDES)("a stance with the %s foot ahead steps with it over the other, which turns on its ball", (lead): void => {
    const rear = otherOf(lead);
    const guard = AutoMovieMotionFight.guard({ ...START, id: "guards", lead });
    const { beats, sites, delay } = readSupports(findStatement(guard, "way/goes", "group"), "a");
    assert.deepEqual(beats, ["begin", "still", "loads", "passes", "guard", "end"]);
    const taken = [`${lead}Sole`, `${rear}ToePads`].sort();
    assert.deepEqual(beats.map(sites), [FEET, FEET, foot(rear), foot(rear), taken, taken]);
    assert.deepEqual(["still", "loads", "passes", "guard"].map(delay), [0.3, 0.3, 0.12, 0.18]);
    // The guard is there with the stance, and both fists come to the jaw with it.
    assert.deepEqual(findStatement(guard, "arrival", "instant").bounds, [{ after: at("@Fight/way/goes/guard"), least: 0, most: 0 }]);
    for (const side of SIDES) {
      const raised = findStatement(guard, `way/${side}Fist/way/raises0/way/arrives`, "goal");
      assert.ok(raised.aim.type === "frame");
      assert.deepEqual(raised.aim.frame, onPart("a", `${side}Palm`));
      assert.deepEqual(findStatement(guard, `way/${side}Fist/arrival`, "instant").bounds?.at(-1)?.after, at("@Fight/goes/guard"));
    }
  });

  test.each(SIDES)("a drawn quantity of a stance or a blow has one name wherever the act uses it, with the %s foot ahead", (lead): void => {
    const fist = { ...STANCE.fist, out: drawnAbout(0.05), ahead: drawnAbout(0.28) };
    const taken: readonly (readonly [number, string])[] = [[0.342, "@Fight/length"], [0.05, "@Fight/fist.out"], [0.28, "@Fight/fist.ahead"]];
    assert.deepEqual(sharedDraws(AutoMovieMotionFight.guard({
      ...START, id: "guards", lead, stance: { ...STANCE, length: drawnAbout(0.342), fist },
    })), new Map(taken));
    // A kick after a change of the feet reads every offset and every heading at several beats.
    assert.deepEqual(sharedDraws(AutoMovieMotionFight.strike({
      ...START, id: "strikes", lead, against: null, speed: null,
      stance: { ...STANCE, length: drawnAbout(0.342), hipsDrop: drawnAbout(0.064), fist },
      timing: { ...TIMING, lowers: drawnAbout(0.075) },
      blow: {
        ...AutoMovieMotionFight.BLOWS.teep, switches: true, sinks: drawnAbout(0.04),
        ends: { x: drawnAbout(0.1), y: drawnAbout(0.2), z: drawnAbout(0.9) },
        kicks: { bears: drawnAbout(3), draws: drawnAbout(7) }, faces: [drawnAbout(-20), drawnAbout(15)],
      },
    })), new Map([
      ...taken, [0.064, "@Fight/hipsDrop"], [0.075, "@Fight/lowers"], [0.04, "@Fight/sinks"],
      [0.1, "@Fight/ends.x"], [0.2, "@Fight/ends.y"], [0.9, "@Fight/ends.z"],
      [3, "@Fight/kicks.bears"], [7, "@Fight/kicks.draws"], [-20, "@Fight/faces.winds"], [15, "@Fight/faces.drives"],
    ]));
  });

  test("closing the hands sooner keeps the same step and both fists on the guard beat", () => {
    const guard = (handArrives: number) => AutoMovieMotionFight.guard({
      ...START, id: "guards", lead: "left", stance: { ...STANCE, handArrives },
    });
    const earlier = guard(0.2);
    const later = guard(0.4);
    for (const id of ["way/goes", "way/leftFist", "way/rightFist"])
      assert.deepEqual(findStatement(earlier, id, "group"), findStatement(later, id, "group"));
    for (const hand of ["left", "right"]) {
      const path = "way/" + hand + "Hand/arrival";
      assert.equal(findStatement(earlier, path, "instant").bounds?.[0]?.prefers, 0.2);
      assert.equal(findStatement(later, path, "instant").bounds?.[0]?.prefers, 0.4);
    }
  });

  test.each(SIDES)("a kick of the rear foot with the %s one ahead stands on the ball of that one until the foot lands", (lead): void => {
    const rear = otherOf(lead);
    const strike = AutoMovieMotionFight.strike({ ...START, id: "strikes", blow: AutoMovieMotionFight.BLOWS.teep, timing: TIMING, lead, against: null, speed: null });
    const { beats, sites } = readSupports(findStatement(strike, "goes", "group"), "a");
    assert.deepEqual(beats, ["begin", "still", "loads", "passes", "guard", "bears", "winds", "drives", "draws", "lands", "stands", "end"]);
    const ball = [`${lead}ToePads`];
    const landed = [...ball, `${rear}Sole`].sort();
    assert.deepEqual(beats.map(sites), [
      FEET, FEET, foot(rear), foot(rear), [`${lead}Sole`, `${rear}ToePads`].sort(), ball, ball, ball, ball, landed, landed, landed,
    ]);
    // Nobody is met, so the foot passes its turning point and its place.
    for (const [index, name, beat] of [[0, "turn", "winds"], [1, "contact", "drives"]] as const) {
      const passes = findStatement(strike, `blow/way/arrives${index}`, "goal");
      assert.ok(passes.aim.type === "frame");
      assert.deepEqual(passes.aim.frame, onPart("a", `${rear}ToePads`));
      assert.deepEqual(findStatement(strike, `blow/arrival${index}`, "instant").bounds?.at(-1)?.after, at(`@Fight/goes/${beat}`));
      assert.deepEqual(findStatement(strike, name, "instant").bounds, [{ after: at(`@Fight/blow/arrival${index}`), least: 0, most: 0 }]);
    }
  });

  test.each(SIDES)("a foot is drawn back half way round from its kick, and out of a spin the way goes on, with the %s one ahead", (lead): void => {
    const drawn = (kind: "teep" | "armada") => {
      const strike = AutoMovieMotionFight.strike({ ...START, id: "strikes", blow: AutoMovieMotionFight.BLOWS[kind], timing: TIMING, lead, against: null, speed: null });
      const { aim } = findStatement(strike, "goes/way/turns7", "goal");
      assert.ok(aim.type === "frame" && typeof aim.turns?.count === "object");
      return [aim.turns.count.from, aim.turns.count.to].map(numberOf);
    };
    // Degrees to the left with the left foot ahead, and to the right with the other.
    const way = lead === "left" ? 1 : -1;
    assert.deepEqual([drawn("teep"), drawn("armada")], [[20 * way, 10 * way], [-310 * way, -320 * way]]);
  });

  test.each(SIDES)("the hips face as the blow states while its foot leaves and is drawn back, with the %s one ahead", (lead): void => {
    const blow: AutoMovieMotionFight.IBlow = { ...AutoMovieMotionFight.BLOWS.teep, kicks: { bears: 3, draws: 7 } };
    const strike = AutoMovieMotionFight.strike({ ...START, id: "strikes", blow, timing: TIMING, lead, against: null, speed: null });
    const [bears, draws] = [4, 7].map((beat) => {
      const { aim } = findStatement(strike, `goes/way/turns${beat}`, "goal");
      assert.ok(aim.type === "frame" && typeof aim.turns?.count === "object");
      return [aim.turns.count.from, aim.turns.count.to].map((value) => numberOf(value) + 0);
    });
    const way = lead === "left" ? 1 : -1;
    assert.deepEqual([bears, draws], [[0, 3 * way], [20 * way, 7 * way]]);
  });

  test("a blow at somebody ends at a contact, and its moments are those of the blow", (): void => {
    const jab = AutoMovieMotionFight.strike({
      ...START, id: "jabs", lead: "left", blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING,
      against: { body: "bag", on: "face" }, speed: { value: 2.5, tolerance: 0.4 },
    });
    for (const [name, moment] of [["guard", "goes/guard"], ["turn", "blow/turn"], ["contact", "blow/contact"]] as const)
      assert.deepEqual(findStatement(jab, name, "instant").bounds, [{ after: at(`@Fight/${moment}`), least: 0, most: 0 }]);
    // The fist that strikes leaves its guard with the blow, and the other one stays.
    const kept = SIDES.map((side) => findStatement(jab, `way/${side}Fist`, "group").statements.some(({ id }) => id === "end"));
    assert.deepEqual(kept, [true, false]);
    // A punch leaves both feet on the ground.
    const { beats, sites } = readSupports(findStatement(jab, "goes", "group"), "a");
    assert.deepEqual(beats.slice(-4), ["winds", "drives", "settles", "end"]);
    for (const beat of beats.slice(-4)) assert.deepEqual(sites(beat), ["leftSole", "rightToePads"]);
  });

  test.each(SIDES)("a %s jab hands the course clock and the named mark to the strike and then returns only the punching arm", (lead) => {
    const other = otherOf(lead);
    const stood = at("ready");
    const jab = (on: string) => AutoMovieMotionFight.strike({
      ...START, id: "jabs", lead, stood, blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING,
      against: { body: { id: "bag", names: { head: "chin" } }, on }, speed: { value: 2.5, tolerance: 0.4 },
    });
    const head = jab("head"), chest = jab("chest");
    assert.deepEqual(findStatement(head, "goes", "group"), findStatement(chest, "goes", "group"));
    assert.deepEqual(findStatement(head, "way", "group"), findStatement(chest, "way", "group"));
    for (const [act, site] of [[head, "chin"], [chest, "chest"]] as const) {
      const hit = findStatement(act, "blow/hits", "group");
      const target = {
        type: "aligned",
        place: onPart("bag", site),
        attitude: { type: "held", frame: onPart("a"), at: stood },
        shared: "@Strike/target",
      };
      const toward = findStatement(hit, "way/arrives", "goal");
      const back = findStatement(hit, "way/back", "goal");
      assert.ok(toward.aim.type === "frame" && toward.aim.frame.type === "aligned");
      assert.deepEqual(toward.aim.frame.place, onPart("a", lead + "MiddleProximal"));
      assert.deepEqual(toward.aim.in, target);
      assert.deepEqual(toward.when, { type: "moment", at: at("@Strike/contact") });
      assert.deepEqual(toward.approach?.from, at("@Strike/turn"));
      assert.ok(back.aim.type === "frame" && back.aim.in.type === "offset");
      assert.deepEqual(back.aim.frame, toward.aim.frame);
      assert.deepEqual(back.aim.in.from, { type: "held", frame: target, at: at("@Strike/contact") });
      assert.deepEqual(back.approach?.from, at("@Strike/begin"));
      assert.deepEqual(back.when, { type: "moment", at: at("@Strike/turn") });
      for (const [event, beat] of [["turn", "winds"], ["contact", "drives"]] as const) {
        assert.deepEqual(findStatement(hit, event, "instant").bounds?.at(-1),
          { after: at("@Fight/goes/" + beat), least: 0, most: 0 });
        assert.deepEqual(findStatement(act, "blow/" + event, "instant").bounds,
          [{ after: at("@Striking/hits/" + event), least: 0, most: 0 }]);
      }
      assert.deepEqual(findStatement(act, "blow/finish", "instant").bounds,
        [{ after: at("@Striking/hits/end"), least: 0, most: 0 }]);
      const returns = findStatement(act, "blow/way", "group").statements;
      assert.deepEqual(returns.map(({ id }) => id), ["returns0"]);
      const palm = findStatement(act, "blow/way/returns0/way/arrives", "goal");
      const guarded = (side: AutoMovieBodySide) => findStatement(act, "way/" + side + "Fist/way/raises0/way/arrives", "goal");
      assert.deepEqual(findStatement(act, "blow/begin", "instant").bounds,
        [{ after: at("@Fight/goes/guard"), least: 0, most: 0 }]);
      assert.deepEqual(findStatement(act, "way/" + lead + "Fist/end", "instant").bounds?.at(-1),
        { after: at("@Fight/blow/begin"), least: 0, most: 0 });
      assert.deepEqual(guarded(lead).when,
        { type: "interval", from: at("@Reach/arrival"), to: at("@Reach/end"), atCoincidence: "moment" });
      assert.deepEqual(guarded(other).when, { type: "interval", from: at("@Reach/arrival"), to: null });
      for (const hand of [lead, other]) {
        const aim = guarded(hand).aim;
        assert.ok(aim.type === "frame");
        assert.deepEqual(aim.frame, onPart("a", hand + "Palm"));
      }
      assert.deepEqual(palm.aim, guarded(lead).aim);
      assert.notDeepEqual(palm.aim, guarded(other).aim);
      assert.deepEqual(findStatement(act, "blow/way/returns0/begin", "instant").bounds,
        [{ after: at("@Striking/finish"), least: 0, most: 0 }]);
      assert.deepEqual(findStatement(act, "end", "instant").bounds,
        [{ after: at("@Fight/goes/end"), least: 0 }, { after: at("@Fight/blow/end"), least: 0 }]);
    }
  });

  test.each([null, { body: "bag", on: "face" }])("a drawn end calls off the feet, the blow and the guard at one moment, against %o", (against): void => {
    const until = { ...STAGE_START, offset: drawnAbout(1.1) };
    const jab = AutoMovieMotionFight.strike({
      ...START, id: "jabs", lead: "left", until, blow: AutoMovieMotionFight.BLOWS.jab, timing: TIMING, against, speed: null,
    });
    const name = "@Fight/cut.offset";
    assert.deepEqual(sharedDraws(jab), new Map([[1.1, name]]));
    for (const part of ["way", "goes/way", "blow/way", ...(against === null ? [] : ["blow/hits/way"])])
      assert.deepEqual(findStatement(jab, part, "group").until, { ...STAGE_START, offset: { type: "shared", id: name, number: until.offset } }, part);
  });

  test("fight stance, blow delivery and timing accept tabled AutoMovieMotionWhen values", (): void => {
    const winds = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.45 }, { at: 1, value: 0.25 }] };
    const drives = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.22 }, { at: 1, value: 0.12 }] };
    const finish = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.4 }, { at: 1, value: 0.2 }] };
    const fistArrives = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0.45 }, { at: 1, value: 0.25 }] };
    const shadow = AutoMovieMotionFight.strike({
      ...START, id: "shadow", lead: "left",
      stance: { ...STANCE, handArrives: finish, fist: { ...STANCE.fist, arrives: fistArrives } },
      blow: { ...AutoMovieMotionFight.BLOWS.jab, drives },
      timing: { ...TIMING, winds, finish },
      against: null, speed: null,
    });
    assert.deepEqual(findStatement(shadow, "goes/winds", "instant").bounds?.[0]?.prefers, winds);
    assert.deepEqual(findStatement(shadow, "goes/drives", "instant").bounds?.[0]?.prefers, drives);
    assert.deepEqual(findStatement(shadow, "cleared", "instant").bounds?.[0]?.prefers, finish);
    assert.deepEqual(findStatement(shadow, "fistBack", "instant").bounds?.[0]?.prefers, fistArrives);
    assert.equal(findStatement(shadow, "goes/winds", "instant").bounds?.[0]?.prefers, winds);
    assert.equal(findStatement(shadow, "fistBack", "instant").bounds?.[0]?.prefers, fistArrives);
    assert.deepEqual(findStatement(shadow, "way/leftFist/end", "instant").bounds?.at(-1),
      { after: at("@Fight/blow/begin"), least: 0, most: 0 });
    assert.deepEqual(findStatement(shadow, "way/leftFist/way/raises0/way/arrives", "goal").when,
      { type: "interval", from: at("@Reach/arrival"), to: at("@Reach/end"), atCoincidence: "moment" });
    for (const side of ["left", "right"])
      assert.equal(findStatement(shadow, "way/" + side + "Hand/arrival", "instant").bounds?.[0]?.prefers, finish);
  });
});
