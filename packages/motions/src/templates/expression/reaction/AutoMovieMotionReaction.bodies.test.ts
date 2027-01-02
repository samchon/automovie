import assert from "node:assert/strict";
import { describe, test } from "vitest";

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

  test.each(["brace", "rocked"] as const)("the feet stay through the %s and the hips recover", (how) => {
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
      assert.ok(hips.z > start(null).position.z + 0.01);
      if (how === "brace") {
        assertNear(played.value("a", "mouthPressLeft", second), 0.45, "lips press");
        for (const hand of hands) assert.ok(pose(hand).position.z > pose("chest").position.z);
      }
    }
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
});
