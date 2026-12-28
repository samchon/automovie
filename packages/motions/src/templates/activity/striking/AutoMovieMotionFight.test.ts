import type { AutoMovieBodySide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";

const STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};
const TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, push: 0.107, sinks: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};
const START = { from: STAGE_START, body: "a", ground: onPart("ground", "top"), stance: STANCE } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

/** Both parts of a foot. */
const foot = (side: AutoMovieBodySide): readonly string[] => [`${side}Heel`, `${side}ToePads`];

describe("Blows by their names", (): void => {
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
  });
});
