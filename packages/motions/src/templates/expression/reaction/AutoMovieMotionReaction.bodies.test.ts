import assert from "node:assert/strict";
import { describe, expect, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { playInterrupted } from "../../../internal/test/staging/playInterrupted";
import { reactionDetails } from "../../../internal/test/staging/reactionDetails";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

function checkPalmHolds({ played, warnings }: ReturnType<typeof drawActs>): string {
  const paths = [0, 1].map((index) => `flinches/way/hands/way/meetsx${index}/way/holds`);
  const given = played.second("flinches/given");
  const leaves = played.second("flinches/leaves");
  const active = (second: number, side: "left" | "right") =>
    Array.from(played.reader.read({ second, side }).relations, (index) =>
      played.motion.relations[index]!.statement.path.join("/")).filter((path) => paths.includes(path));
  const holds = played.report.statements.filter(({ statement }) => paths.includes(statement.path.join("/")));
  const details = JSON.stringify({ given, leaves, holds, warnings });
  const palms = played.motion.relations.filter(({ statement }) => paths.includes(statement.path.join("/")));
  expect.soft(palms.map(({ statement }) => statement.path.join("/")), details).toEqual(paths);
  for (const { interval } of palms) {
    expect.soft(interval.start, details).toBe(given);
    expect.soft(interval.end, details).toBe(leaves);
  }
  // A live pair at a boundary and a proved hold throughout are separate requirements.
  expect.soft([active(given, "left"), active(given, "right"), active(leaves, "left"), active(leaves, "right")],
    details).toEqual([[], paths, paths, []]);
  return details;
}

// Both heel/toe pairs meet ground with friction stated on only one side.
function footWarnings(statement: number) {
  return [0, 1, 2, 3].map((index) => ({
    domain: "compiler", producer: "AutoMovieKinematicsStagingReading.read",
    kind: "missing", severity: "warning", value: 0.62, sources: [], iterations: [],
    segments: ["statements", statement, "statements", 4, "statements", 0, "statements", 6, "statements", index, "friction"],
    path: `$.statements[${statement}].statements[4].statements[0].statements[6].statements[${index}].friction`,
    expected: "A friction of both sides",
    reason: `Only one side of "touch${index}" states a friction. Its 0.62 is assumed for the pair.`,
    fix: "State the friction of the material on the other side, or that of this relation.",
  }));
}

describe("Reactions of a person: give, stagger, and fall", (): void => {
  test.each([
    [{}, 0.42, 0.31, 0.56],
    [{ rises: 0.47 }, 0.47, 0.31, 0.56],
    [{ holds: 0.27 }, 0.42, 0.27, 0.56],
    [{ recovers: 0.66 }, 0.42, 0.31, 0.66],
  ] as const)("a custom reaction moves only the requested beat and those after it, %j", (timing, rise, hold, recovery) => {
    const played = playActs({
      seconds: 2, bodies: [placeStrider("a")],
      statements: [AutoMovieMotionReaction.give({
        id: "gives", from: STAGE_START, stood: STAGE_START, body: "a", how: { lean: 9, goes: 0.06, times: [0.42, 0.31, 0.56] },
        way: { x: 0, z: 1 }, share: 1, chestAngle: 3, side: "left", notices: 0.2, ...timing,
      })],
    });
    const given = 0.2 + rise;
    const leaves = given + hold;
    const end = leaves + recovery;
    const joins = ["gives/given", "gives/leaves", "gives/end"];
    assertJoined(played, "a", [null, "chest", "leftSole", "rightSole"], joins);
    const events = played.motion.events.filter(({ kind, statement }) => kind === "instant" && joins.includes(statement.path.join("/")));
    assert.deepEqual(events.map(({ statement }) => statement.path.join("/")), joins);
    const start = played.pose("a", 0);
    for (const [index, second] of [given, leaves, end].entries()) {
      assertNear(events[index]!.second, second, joins[index]!);
      for (const side of ["left", "right"] as const) {
        const moment = events[index]!.second;
        const pose = played.pose("a", moment, side);
        for (const foot of ["leftSole", "rightSole"])
          assertNear(distanceOf(pose(foot).position, start(foot).position), 0, `${foot} stays through ${joins[index]}`);
        if (index < 2) assert.ok(pose(null).position.z > start(null).position.z + 0.01, "the hips give forward");
        else assertNear(pose(null).position.z, start(null).position.z, "the hips return");
        const sample = played.reader.read({ second: moment, side, rates: true }).bodies[0];
        assert.ok(sample?.type === "present" && sample.velocities);
        const dt = side === "left" ? -0.00001 : 0.00001;
        const speed = (played.frame("a", null, moment + dt).position.z - pose(null).position.z) / dt;
        assertNear(sample.velocities[2]!, speed, `hip speed ${side} of ${joins[index]}`, 0.001);
      }
    }
  });

  test.each(["duck", "brace", "rocked"] as const)("the feet stay through the %s and the hips recover", (how) => {
    const body = placeAthlete("a", "f-average", how === "rocked" ? "feet" : "guard");
    assert.ok(body.rig.type === "rig");
    const channels = ["Left", "Right"].flatMap((side) => ["browDown", "mouthPress", "nostrilDilate"].map((name) => ({
      id: name + side, unit: "share" as const, rest: 0, range: { least: 0, most: 1 },
    })));
    const played = playActs({
      seconds: 3,
      bodies: [how === "brace" ? { ...body, rig: { ...body.rig, channels: [...(body.rig.channels ?? []), ...channels] } } : body],
      statements: [AutoMovieMotionReaction.give({
        id: "gives", from: STAGE_START, body: "a", how, way: { x: 0, z: 1 },
        share: 1, chestAngle: 5, side: "right", notices: 0.2,
      })],
    }, reactionDetails);
    const joins = ["gives/given", "gives/leaves", "gives/end"];
    const hands = how === "rocked" ? [] : ["leftPalm", "rightPalm"];
    assertActJoins(played, "a", [null, "chest", "leftSole", "rightSole", ...hands], joins);
    const start = played.pose("a", 0);
    for (const name of joins) {
      const second = played.second(name);
      const pose = played.pose("a", second);
      const hips = pose(null).position;
      for (const foot of ["leftSole", "rightSole"])
        assertNear(distanceOf(pose(foot).position, start(foot).position), 0, foot + " at " + name);
      if (name === "gives/end") {
        assertNear(distanceOf(hips, start(null).position), 0, "hips recover");
        if (how === "brace") assertNear(played.value("a", "mouthPressLeft", second), 0, "lips relax");
        continue;
      }
      if (how === "duck") {
        assert.ok(hips.y < start(null).position.y - 0.2 && hips.z < start(null).position.z - 0.1);
        for (const side of ["left", "right"])
          assertNear(distanceOf(pose(side + "Palm").position, pose(side + "ThighFront").position), 0, side + " hand on thigh");
      } else {
        assert.ok(hips.z > start(null).position.z + 0.01);
        if (how === "brace") {
          assertNear(played.value("a", "mouthPressLeft", second), 0.45, "lips press");
          for (const hand of hands) assert.ok(pose(hand).position.z > pose("chest").position.z);
        }
      }
    }
  });

  test("the hips give along the way of a hit and come back over the feet", (): void => {
    const body = placeAthlete("a", "f-average", "guard");
    const act = AutoMovieMotionReaction.give({
      id: "flinches", from: STAGE_START, body: "a", how: "flinch", way: { x: 0, z: -1 },
      share: 0.8, chestAngle: 5, side: "right", notices: 0.2, rises: 0.3, holds: 0.2, recovers: 0.4,
    });
    const preferred = secondsOf(act);
    const drawn = drawActs({ bodies: [body], statements: [act] });
    assert.deepEqual(drawn.errors, []);
    const played = drawn.played;
    const given = played.second("flinches/given");
    const leaves = played.second("flinches/leaves");
    const end = played.second("flinches/end");
    // A numeric rise is a preferred duration. Any extension has to be
    // reported on that rise and must carry through the other two beats.
    const rise = played.report.statements.find(({ statement }) => statement.path.join("/") === "flinches/way/goes/given");
    assert.ok(rise && rise.answers.some(({ part, outcome }) => part === null && outcome.type === "met"));
    const delays = rise.answers.filter(({ part }) => part === "prefers");
    assert.equal(delays.length, given > 0.501 ? 1 : 0);
    const delay = delays[0];
    if (delay) {
      assert.ok(delay.wish && delay.outcome.type === "nearest" && delay.outcome.remains.unit === "s");
      assertNear(delay.interval.start, 0.2, "reaction begins");
      assertNear(delay.interval.end, given, "reaction peaks");
      assertNear(delay.outcome.remains.value, given - 0.5, "reported rise extension", 0.001);
    }
    const extension = delay?.outcome.type === "nearest" ? delay.outcome.remains.value : 0;
    // The declared travel of the full-strength flinch needs more than the preferred
    // 0.3 s rise after the 0.2 s notice: the extension is real and reported.
    assert.ok(given > 0.5 + 0.001, `the full-strength flinch extends the preferred rise: ${given}`);
    assert.equal(delays.length, 1, "the extension is reported on the rise preference");
    assert.ok(drawn.warnings.some(({ kind }) => kind === "missed"), JSON.stringify(drawn.warnings));
    for (const [name, second] of [["given", 0.5], ["leaves", 0.7], ["end", 1.1]] as const) {
      assertNear(preferred(name), second, name, 0.001);
      assertNear(played.second(`flinches/${name}`), second + extension, name, 0.001);
    }
    // A later preferred beat does not change the displacement required at the original instant.
    const hipAt = (second: number) => played.frame("a", null, second).position;
    const hips = JSON.stringify({
      positions: [0, 0.5, given, leaves, end].map((t) => [t, hipAt(t)]),
      goals: played.report.statements.filter(({ statement }) =>
        ["flinches/way/goes/way/rootAt1", "flinches/way/goes/way/rootAt2"].includes(statement.path.join("/"))),
      warnings: drawn.warnings,
    });
    // Keep the later hold, recovery and warning checks visible if the original instant misses.
    expect.soft(hipAt(0.5).z, `hips begin to give at 0.5 s: ${hips}`).toBeLessThan(hipAt(0).z - 0.01);
    expect.soft(hipAt(given).z, `hips give back at given ${given}: ${hips}`).toBeLessThan(hipAt(0).z - 0.001);
    expect.soft(hipAt(leaves).z, `hips give back at leaves ${leaves}: ${hips}`).toBeLessThan(hipAt(0).z - 0.01);
    expect.soft(hipAt(leaves).z, `hips hold their give from given to leaves: ${hips}`).toBeLessThanOrEqual(hipAt(given).z + 0.001);
    const recovery = played.report.statements.find(({ statement }) => statement.path.join("/") === "flinches/way/goes/way/rootAt3");
    assert.ok(recovery && recovery.answers.length > 0);
    assertNear(played.frame("a", null, end).position.z, played.frame("a", null, 0).position.z, () => JSON.stringify({
      end, recovery, hips: [0, given, leaves, end].map((t) => played.frame("a", null, t).position),
    }), 0.001);
    // The startle is shown at four fifths strength until the hands leave.
    for (const [name, full] of [["jawOpen", 0.4], ["eyeWideLeft", 0.7], ["eyeWideRight", 0.7]] as const) {
      // One multiply and a cubic read at either end of the hold, in shares.
      for (const at of [given, leaves]) assertNear(played.value("a", name, at), 0.8 * full, name, 8 * Number.EPSILON);
      assertNear(played.value("a", name, end), 0, `${name} at rest`, 8 * Number.EPSILON);
    }
    assertJoined(played, "a", [null, "chest"], ["flinches/given", "flinches/leaves", "flinches/end"]);
    // The preferred warning names the given instant whose numeric rise was extended.
    const riseWarnings = drawn.warnings.filter(({ kind, reason }) => kind === "missed" && reason.includes("flinches/way/goes/given"));
    assert.deepEqual(riseWarnings.map(({ severity, value }) => [severity, value]), [["warning", extension]]);
    assert.equal(riseWarnings[0]!.producer, "AutoMovieKinematicsFindingPlacing.write");
    assert.equal(riseWarnings[0]!.path, "$.statements[1].statements[4].statements[0].statements[2]");
    assert.match(riseWarnings[0]!.reason, /^The instant flinches\/way\/goes\/given is missed by /);
    const palmDetails = checkPalmHolds(drawn);
    assert.deepEqual(drawn.warnings, [...riseWarnings, ...footWarnings(1)], palmDetails);
  });

  test("a feasible reaction meets its preferred rise without extension", () => {
    const body = placeAthlete("a", "f-average", "guard");
    const feasible = AutoMovieMotionReaction.give({
      id: "flinches", from: STAGE_START, body: "a", how: "flinch", way: { x: 0, z: -0.1 },
      share: 0.2, chestAngle: 5, side: "right", notices: 0.2, rises: 0.3, holds: 0.2, recovers: 0.4,
    });
    const feasibleDrawn = drawActs({ bodies: [body], statements: [feasible] });
    assert.deepEqual(feasibleDrawn.errors, []);
    assert.deepEqual(feasibleDrawn.warnings, footWarnings(1));
    const feasiblePlayed = feasibleDrawn.played;
    const feasibleRise = feasiblePlayed.report.statements.find(({ statement }) => statement.path.join("/") === "flinches/way/goes/given");
    assert.ok(feasibleRise && feasibleRise.answers.every(({ part, outcome }) => part !== "prefers" || outcome.type === "met"));
    assert.equal(feasibleRise.answers.filter(({ part }) => part === "prefers").length, 0, "no rise preference is reported");
    for (const [name, second] of [["given", 0.5], ["leaves", 0.7], ["end", 1.1]] as const)
      assertNear(feasiblePlayed.second(`flinches/${name}`), second, `feasible ${name}`, 0.001);
    assert.ok(feasiblePlayed.frame("a", null, 0.5).position.z < feasiblePlayed.frame("a", null, 0).position.z, "feasible hips give back");
  });

  test("a hard endpoint keeps its instant and reports the squeezed notice", () => {
    const body = placeAthlete("a", "f-average", "guard");
    const hard = AutoMovieMotionReaction.give({
      id: "flinches", from: STAGE_START, body: "a", how: "flinch", way: { x: 0, z: -1 },
      share: 0.8, chestAngle: 5, side: "right", notices: 0.2, rises: at("hard"), holds: 0.2, recovers: 0.4,
    });
    const hardDrawn = drawActs({ bodies: [body], statements: [after("hard", STAGE_START, 0.5), hard] });
    assertNear(hardDrawn.played.second("flinches/given"), 0.5, "hard endpoint holds at 0.5 s", 0.001);
    const hardRise = hardDrawn.played.report.statements.find(({ statement }) => statement.path.join("/") === "flinches/way/goes/given");
    assert.ok(hardRise && hardRise.answers.filter(({ part }) => part === "prefers").length === 0, "no rise preference on a hard endpoint");
    const still = hardDrawn.played.report.statements.find(({ statement }) => statement.path.join("/") === "flinches/way/goes/still");
    const stillPreference = still?.answers.find(({ part }) => part === "prefers");
    const stillOutcome = stillPreference?.outcome;
    if (stillPreference === undefined || stillOutcome?.type !== "nearest" || stillOutcome.remains.unit !== "s") assert.fail(JSON.stringify(still?.answers));
    assert.equal(stillPreference.wish, true);
    assert.deepEqual([...hardDrawn.errors], []);
    assert.deepEqual(hardDrawn.warnings.filter(({ reason }) => /^The instant flinches\/way\/goes\/still is missed by /.test(reason))
      .map(({ severity, kind, value }) => [severity, kind, value]), [["warning", "missed", stillOutcome.remains.value]]);
    assertNear(stillPreference.interval.start, 0, "still notice interval start");
    assertNear(stillPreference.interval.end, hardDrawn.played.second("flinches/way/goes/still"), "still notice interval end");
    assert.ok(stillOutcome.remains.value < -0.001, `still preference gives signed seconds residual ${stillOutcome.remains.value}`);
    assertNear(stillOutcome.remains.value, hardDrawn.played.second("flinches/way/goes/still") - 0.2, "still residual matches the squeezed notice", 0.001);
    const hardErrors = hardDrawn.errors.filter(({ kind }) => kind === "missed");
    const hardWarnings = hardDrawn.warnings.filter(({ kind }) => kind === "missed");
    const palmDetails = checkPalmHolds(hardDrawn);
    expect.soft(hardDrawn.warnings.slice(1), palmDetails).toEqual(footWarnings(2));
    assert.ok(hardErrors.every(({ reason }) => reason.includes("flinches/way/goes/")), JSON.stringify(hardDrawn.errors));
    assert.ok(hardWarnings.every(({ reason }) => reason.includes("flinches/way/goes/")), JSON.stringify(hardWarnings));
    assert.ok([...hardErrors, ...hardWarnings].some(({ reason }) => reason.includes("flinches/way/goes/still")),
      JSON.stringify([...hardErrors, ...hardWarnings].map(({ reason }) => reason)));
    for (const [name, second] of [["given", 0.5], ["leaves", 0.7], ["end", 1.1]] as const)
      assertNear(hardDrawn.played.second(`flinches/${name}`), second, `hard ${name} downstream`, 0.001);
    assert.ok(hardDrawn.played.frame("a", null, 0.7).position.z < hardDrawn.played.frame("a", null, 0).position.z, "hard play still moves the hips toward the way");
    assert.ok(hardDrawn.played.second("flinches/way/goes/still") < 0.2 - 0.001,
      `the still notice gives way: ${hardDrawn.played.second("flinches/way/goes/still")}`);
    // Keep every undecided interval visible with its producer and full authored path.
    const [notice, ...remaining] = hardDrawn.warnings;
    assert.deepEqual([notice?.kind, notice?.severity, notice?.value],
      ["missed", "warning", stillOutcome.remains.value], JSON.stringify(hardDrawn.warnings));
    assert.equal(notice?.producer, "AutoMovieKinematicsFindingPlacing.write");
    assert.equal(notice?.path, "$.statements[2].statements[4].statements[0].statements[1]");
    assert.deepEqual(remaining, footWarnings(2), palmDetails);
  });

  const lean = {
    id: "gives", from: STAGE_START, body: "a", stood: STAGE_START,
    how: { lean: 9, goes: 0.06, times: [0.42, 0.31, 0.56] }, way: { x: 0, z: 1 },
    share: 1, chestAngle: 3, side: "left", notices: 0.2,
  } as const;
  const recovery = [["given", 0.62], ["leaves", 0.93], ["end", 1.49]] as const;

  test("a cut cancels direct and nested instants at equality without erasing a live alias", () => {
    const cut = at("stop");
    const beats = [after("before", STAGE_START, 0.25), after("equal", cut, 0), after("later", cut, 0.25)];
    const { motion, second } = playActs({
      bodies: [GROUND], seconds: 1,
      statements: [
        after("stop", STAGE_START, 0.5),
        { type: "group", id: "outer", until: cut, statements: [
          ...beats, { type: "group", id: "inner", statements: beats },
        ] },
        after("live", at("outer/inner/equal"), 0),
      ],
    });
    for (const group of ["outer", "outer/inner"]) {
      const path = (name: string) => group + "/" + name;
      assert.equal(second(path("before")), 0.25);
      for (const name of ["equal", "later"])
        assert.deepEqual(motion.instants.filter(({ statement }) =>
          statement.path.join("/") === path(name)).map((instant) => instant.second), [null]);
    }
    assert.equal(second("live"), 0.5);
    assert.deepEqual(motion.events.filter(({ kind, statement }) =>
      kind === "instant" && ["outer", "live"].includes(statement.path[0]!))
      .map(({ statement, second }) => [statement.path.join("/"), second]),
    [["outer/before", 0.25], ["outer/inner/before", 0.25], ["live", 0.5]]);
  });

  test("an uncut lean publishes both names of each recovery cue", () => {
    const played = playActs({ bodies: [placeStrider("a")], statements: [AutoMovieMotionReaction.give(lean)] });
    for (const [name, time] of recovery) {
      assertNear(played.second("gives/" + name), time, name);
      assert.equal(played.second("gives/way/goes/" + name), played.second("gives/" + name), name);
    }
  });

  test("a cut in a lean releases the four foot contacts and keeps the three recovery cues", () => {
    const give = AutoMovieMotionReaction.give({ ...lean, until: { type: "instant", id: "cut" } });
    const played = playInterrupted(give, [placeStrider("a")], "a", "chest", 0.41,
      [0, 1, 2, 3].map((i) => "goes/way/touch" + i));
    for (const [name, time] of recovery) {
      assertNear(played.second("gives/" + name), time, name);
      const nested = "gives/way/goes/" + name;
      assertNear(secondsOf(give, "way/goes")(name), time, nested);
      assert.deepEqual(played.motion.instants.filter(({ statement }) =>
        statement.path.join("/") === nested).map(({ second }) => second), [null], nested);
      assert.ok(!played.motion.events.some(({ statement }) => statement.path.join("/") === nested), nested);
    }
  });

  test("a cut between tipping and the first catch releases the left heel and toe pads", () => {
    const stagger = AutoMovieMotionReaction.stagger({
      id: "staggers", from: STAGE_START, until: { type: "instant", id: "cut" }, body: "a",
      notices: 0.2, way: { x: 0, z: -1 }, tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
      steps: [{ side: "right", goes: 0.35, until: null }, { side: "left", goes: 0.45, until: null }], opening: { left: "caught0", right: "tipped" },
    });
    const played = playInterrupted(stagger, [placeAthlete("a", "f-average", "floor")], "a", "rightSole", 0.55,
      ["touch0", "touch1"]);
    assertNear(played.second("staggers/tipped"), 0.45, "first release");
    assertNear(played.second("staggers/caught0"), 0.85, "first catch");
    assertNear(played.second("staggers/caught1"), 1.25, "second catch");
  });

  test("a stagger tips, steps after the weight and ends in a stand", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionReaction.stagger({
        id: "staggers", from: STAGE_START, body: "a", notices: 0.2, way: { x: 0, z: -1 },
        steps: [{ side: "right", goes: 0.35, until: null }, { side: "left", goes: 0.45, until: null }], opening: { left: "caught0", right: "tipped" },
        tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
      })],
    }, reactionDetails);
    for (const [name, second] of [["still", 0.2], ["tipped", 0.45], ["lifts0", 0.65], ["caught0", 0.85], ["lifts1", 1.05], ["caught1", 1.25], ["stands", 1.65], ["end", 1.65]] as const) {
      assertNear(played.second(`staggers/${name}`), second, name);
    }
    assert.ok(played.frame("a", "rightSole", 1.65).position.z < played.frame("a", "rightSole", 0).position.z - 0.2, "right foot stepped back");
    assert.ok(played.frame("a", "leftSole", 1.65).position.z < played.frame("a", "leftSole", 0).position.z - 0.25, "left foot stepped back");
    assertCourseJoins(played, "a", [null, "leftSole", "rightSole"], ["still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands", "end"].map((name) => `staggers/${name}`));
    assertSupportRate(played, "a", "rightSole", "staggers/caught0", "lands");
    assertSupportRate(played, "a", "leftSole", "staggers/caught1", "lands");
  });

  test("a fall onto the back brings the upper back down to the ground", (): void => {
    const body = placeAthlete("a", "f-average", "floor", "rounded");
    const back = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsBack", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "back",
        seated: 0.5, rolls: 0.4, supine: 0.4, rollLean: -45, seat: -0.54,
      })],
    }, reactionDetails);
    for (const [name, second] of [["still", 0.2], ["seated", 0.7], ["rolls", 1.1], ["supine", 1.5], ["end", 1.5]] as const) {
      assertNear(back.second(`fallsBack/${name}`), second, name);
    }
    assert.ok(back.frame("a", "upperBack", 1.5).position.y < back.frame("a", "upperBack", 0).position.y - 0.8, "upper back reaches ground in back fall");
    assertCourseJoins(back, "a", [null, "chest", "upperBack"], ["still", "seated", "rolls", "supine", "end"].map((name) => `fallsBack/${name}`));
    for (const [beat, part] of [["seated", "seat"], ["rolls", "lowerBack"], ["supine", "upperBack"], ["supine", "headBack"]] as const)
      assertSupportRate(back, "a", part, "fallsBack/" + beat, "lands");
  });

  test("a fall onto the front brings the chest down to the ground", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const front = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionReaction.fall({
        id: "fallsFront", from: STAGE_START, body: "a", ground: GROUND_TOP, notices: 0.2, onto: "front",
        kneels: 0.5, braced: 0.4, prone: 0.5, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
        kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
      })],
    }, reactionDetails);
    for (const [name, second] of [["still", 0.2], ["kneels", 0.7], ["braced", 1.1], ["prone", 1.6], ["end", 1.6]] as const) {
      assertNear(front.second(`fallsFront/${name}`), second, name);
    }
    assert.ok(front.frame("a", "chest", 1.6).position.y < front.frame("a", "chest", 0).position.y - 0.8, "chest reaches ground in front fall");
    assertCourseJoins(front, "a", [null, "chest"], ["still", "kneels", "braced", "prone", "end"].map((name) => `fallsFront/${name}`));
    for (const side of ["left", "right"]) {
      assertSupportRate(front, "a", side + "Knee", "fallsFront/kneels", "lands");
      assertSupportRate(front, "a", side + "Knee", "fallsFront/braced", "leaves");
      assertSupportRate(front, "a", side + "Palm", "fallsFront/braced", "lands");
    }
    for (const part of ["abdomen", "sternum"]) assertSupportRate(front, "a", part, "fallsFront/prone", "lands");
  });
});
