import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

useStageCompiler();

/** Compare the declared changes of support with both sides of the played beat. */
function atBeats(...names: string[]): (played: Required<IPlayedActs>) => string {
  return (played) => {
    const { motion, report, reader } = played;
    const index: number = motion.bodies.findIndex(({ id }) => id === "a");
    const beats = names.map((name) => {
      const second: number = played.second(name);
      const sides = (["left", "right"] as const).map((side) => {
        const sample = reader.read({ second, side, rates: true });
        const body = sample.bodies[index];
        if (body?.type !== "present") return { side, absent: true };
        const frame = played.pose("a", sample);
        const contacts = Array.from(sample.relations, (i) => motion.relations[i]!.statement.path.join("/"));
        return {
          side, contacts, hips: frame(null).position, velocity: body.velocities?.slice(0, 3),
          rightHeel: frame("rightHeel").position, leftToePads: frame("leftToePads").position,
        };
      });
      const limits = report.limits.flatMap(({ limit, answer }) =>
        answer.interval.start <= second && second <= answer.interval.end && answer.outcome.type !== "met"
          ? [{ part: limit.part, field: limit.field, worst: answer.worst, interval: answer.interval }]
          : []);
      return { name, second, sides, limits };
    });
    return JSON.stringify(beats);
  };
}

describe("Dancing of a person", (): void => {
  test("a lowered sway meets every statement and brings the hips to each side on its beat", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionDance.sway({ id: "dances", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes: 1, ends: "far", closes: 0.4, aside: 0.04, trails: 0.2, sinks: 0.02 })],
    }, atBeats("dances/beat2", "dances/beat4", "dances/up4"));
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertNear(played.second("dances/beat1"), 0.6, "beat1");
    assertNear(played.second("dances/up1"), 0.85, "up1");
    assertNear(played.second("dances/beat2"), 1.1, "beat2");
    assertNear(played.second("dances/stood"), 2.75, "stood");
    assertActJoins(played, "a", [null, "leftSole", "rightSole"], [
      "dances/still", "dances/beat1", "dances/up1", "dances/beat2", "dances/up2", "dances/beat3", "dances/up3", "dances/beat4", "dances/up4",
    ]);
    for (let beat = 1; beat <= 4; ++beat) {
      const time = played.second("dances/beat" + beat);
      assertNear(time, 0.6 + (beat - 1) * 0.5, "beat " + beat, 0.001);
      assertNear(played.second("dances/up" + beat), time + 0.25, "up " + beat, 0.001);
      for (const side of ["left", "right"] as const) {
        const sample = played.reader.read({ side, second: time });
        assert.equal(sample.relations.length, 4);
        assert.ok(played.pose("a", sample)(null).position.x * (beat % 2 === 1 ? 1 : -1) > 0.01);
      }
    }
    assert.ok(played.frame("a", null, 0.6).position.x > 0.01, "hips sway left on beat1");
    assert.ok(played.frame("a", null, 1.1).position.x < -0.01, "hips sway right on beat2");
  });

  test.each([0, 0.35])("two vertical sway passes keep their dips without numbered aliases at overlap %s", (overlap) => {
    const sway = (numbered: boolean) => playActs({
      seconds: 2.8, bodies: [placeAthlete("a", "f-average", "feet")],
      statements: [AutoMovieMotionDance.sway({
        id: "pulse", from: STAGE_START, body: "a", opens: 0.6, seconds: 0.6, passes: 2, overlap, closes: 0.4, sinks: 0.04, numbered,
      })],
    });
    const named = sway(true), compact = sway(false);
    const beats = ["still", "beat1", "up1", "beat2", "up2", "beat3", "up3", "stood"];
    assertActJoins(named, "a", [null, "leftSole", "rightSole"], beats.map((beat) => "pulse/" + beat));
    const labels = compact.motion.instants.flatMap(({ statement: { path } }) =>
      path.length === 2 && path[0] === "pulse" ? [path[1]] : []);
    assert.deepEqual(labels.sort(), ["begin", "end", "still", "stood"]);
    assertNear(compact.second("pulse/stood"), 2.5, "two dips and the closing rise");
    for (const [index, beat] of beats.entries()) {
      const time = index === 7 ? 2.5 : 0.3 * (index + 1);
      assertNear(named.second("pulse/" + beat), time, beat);
      for (const side of ["left", "right"] as const) {
        const a = named.pose("a", time, side), b = compact.pose("a", time, side);
        for (const part of [null, "leftSole", "rightSole"])
          assertNear(distanceOf(a(part).position, b(part).position), 0, beat + " from the " + side);
        const sample = compact.reader.read({ second: time, side, rates: true });
        assert.equal(sample.relations.length, 4);
        const body = sample.bodies[0];
        assert.ok(body?.type === "present" && body.velocities);
        if (beat.startsWith("beat")) {
          assert.ok(b(null).position.y < compact.frame("a", null, 0).position.y - 0.015);
          assertNear(body.velocities[1]!, 0, "vertical reversal at " + beat, 0.001);
        }
      }
    }
  });

  test.each(["scene", "leg"] as const)("steps to beats of the %s lift the foot, set its ball at its place and lower the hips", (by): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      seconds: 1.8, bodies: [body],
      statements: [AutoMovieMotionDance.steps({
        id: "dances", from: STAGE_START, body: "a", by, lift: 0.06, closes: null,
        opening: { left: "off one", right: "off two" },
        steps: [
          { name: "one", at: 0.8, side: "left", until: null, foot: { x: 0.25, z: 0.1 }, hips: { x: 0.12, z: 0.05 }, rises: -0.04, air: 0.3, bears: "Sole", ball: true },
          { name: "two", at: 1.5, side: "right", until: null, foot: { x: 0.25, z: 0.25 }, facing: 0, rises: 0.02, air: 0.4, bears: "ToePads" },
        ],
      })],
    }, atBeats("dances/mid one", "dances/one", "dances/off two"));
    assertActJoins(played, "a", [null, "leftToePads", "rightSole"], [
      "dances/off one", "dances/mid one", "dances/one", "dances/off two", "dances/mid two", "dances/two",
    ]);
    for (const [beat, before, after] of [["off one", 4, 2], ["one", 2, 3], ["off two", 3, 1], ["two", 1, 2]] as const) {
      const second = played.second("dances/" + beat);
      assert.deepEqual((["left", "right"] as const).map((side) => played.reader.read({ second, side }).relations.length), [before, after], beat);
    }
    for (const [name, second] of [["off one", 0.5], ["mid one", 0.65], ["one", 0.8], ["off two", 1.1], ["mid two", 1.3], ["two", 1.5], ["end", 1.5]] as const) {
      assertNear(played.second(`dances/${name}`), second, name);
    }
    for (const site of ["rightHeel", "rightToePads"]) {
      const planted = played.frame("a", site, 0).position;
      const leaving = played.frame("a", site, played.second("dances/off two"), "left").position;
      assertNear(leaving.x, planted.x, `${site} stays planted through the transfer`, 0.001);
    }
    assert.ok(played.frame("a", "leftSole", 0.65).position.y > 0.03, "swing foot clears lift at mid one");
    assert.ok(played.frame("a", "leftToePads", 0.8).position.x > 0.2, "ball step places toes at scene x");
    const unit = by === "scene" ? 1 : Math.sqrt(0.09 * 0.09 + 0.9 * 0.9 + 0.03 * 0.03) * 1629.4 / 1695;
    for (const [part, time, ahead] of [["leftToePads", 0.8, 0.1], ["rightSole", 1.5, 0.25]] as const) {
      const start = played.frame("a", part, 0).position;
      const expected = { ...start, x: start.x + 0.25 * unit, z: start.z + ahead * unit };
      for (const side of ["left", "right"] as const)
        assertNear(distanceOf(played.frame("a", part, time, side).position, expected), 0, part + " at landing", 0.001);
      const later = played.frame("a", part, time + 0.00001).position;
      assertNear(distanceOf(later, played.frame("a", part, time).position) / 0.00001, 0, part + " at rest after landing", 0.001);
    }
    assert.ok(played.frame("a", null, 0.8).position.y < played.frame("a", null, 0).position.y - 0.01, "negative rises lowers hips on step one");
    assertNear(distanceOf(played.frame("a", null, 0.8, "left").position, played.frame("a", null, 0.8).position), 0, "hip continuity at step join", 0.005);
  });

  test("a sway goes aside and down as far as it is asked to, without a jump at its beats", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionDance.sway({
        id: "sways", from: STAGE_START, body: "a", opens: 0.8, seconds: 0.5, overlap: 0.2, passes: 1, ends: "far", closes: 0.4, aside: 0.05, trails: 0.2, sinks: 0.04, free: ["leftToePads"],
      })],
    }, atBeats("sways/beat1", "sways/beat4", "sways/up4"));
    assertNear(played.second("sways/still"), 0.4, "opens/2 sets still");
    assertNear(played.second("sways/beat1"), 0.8, "opens sets beat1");
    for (const side of ["left", "right"] as const)
      assert.equal(played.reader.read({ second: played.second("sways/beat4"), side }).relations.length, 3);
    const restY: number = played.frame("a", null, 0).position.y;
    assert.ok(played.frame("a", null, 0.8).position.y < restY - 0.015, "sinks lowers hips on beat1");
    assert.ok(played.frame("a", null, 0.8).position.x > 0.02, "aside shifts hips left on odd beat");
    assert.ok(played.frame("a", null, 1.3).position.x < -0.02, "aside shifts hips right on even beat");
    for (const join of [0.8, 1.05, 1.3, 2.55]) {
      assertNear(distanceOf(played.frame("a", null, join, "left").position, played.frame("a", null, join).position), 0, `continuity at ${join}`, 0.005);
    }
  });
});
