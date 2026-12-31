import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inTurn } from "../../../executable/cases/staged/inTurn";
import { ZERO } from "../../../internal/statement/ZERO";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

useStageCompiler();

const { actOf, secondOf, span } = checkVaried;
const GROUND = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const walker = (who: checkVaried.Who) =>
  placeWalker({
    id: who, legs: 2, height: 0.52, speed: 0, x: who === "named" ? 0 : 4,
    sole: who === "named" ? { x: 0.03, z: 0.06 } : { x: 0.025, z: 0.05 },
  });

test.each(["walk", "onMarks"] as const)("Walk.%s varies the first transfer while the feet reach and keep their own places", (kind) => {
  const ground = onPart("ground", "top");
  checkVaried({
    seconds: 2, props: [GROUND], body: walker,
    numbers: { loads: span(0.4, "begin", "off1") },
    cut: ["off1", "mid1", "foot0"],
    act: (who, { loads }, stop) => {
      const course = {
        ...stop,
        id: actOf(who), from: STAGE_START, loads, seconds: 0.6, shared: 0.25,
        body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
      };
      const x = who === "named" ? 0 : 4;
      return [kind === "walk"
        ? AutoMovieMotionWalk.walk({
            ...course, by: "scene", arms: null, on: "Sole", lifts: 0.07,
            ...inTurn([{ side: "left", z: 0.12 }, { side: "right", z: 0.12 }]),
          })
        : AutoMovieMotionWalk.onMarks({
            ...course, ground, opening: { left: "off1", right: "off2" },
            marks: [
              { side: "left", until: null, to: shifted(ground, { x: x + 0.1, z: 0.12 }), lift: 0.04, leans: 0.5 },
              { side: "right", until: null, to: shifted(ground, { x: x - 0.1, z: 0.12 }), lift: 0.04, leans: 0.5 },
            ],
          })];
    },
    holds: (played, who) => {
      const time = (name: string) => secondOf(played, who, name);
      const beats = ["off1", "mid1", "land1", "off2", "mid2", "land2"];
      assertActJoins(played, who, [null, "foot0", "foot1"], beats.map((name) => actOf(who) + "/" + name));
      assertNear(time("land1") - time("off1"), 0.45, "first swing");
      assertNear(time("off2") - time("land1"), 0.15, "shared support");
      assertNear(time("land2") - time("off2"), 0.45, "second swing");
      for (const [foot, step] of [["foot0", 1], ["foot1", 2]] as const) {
        const start = played.frame(who, foot, 0).position;
        const goal = { ...start, z: start.z + 0.12 };
        const place = (second: number) => played.frame(who, foot, second).position;
        assertNear(distanceOf(place(time("off" + step)), start), 0, who + " " + foot + " before departure");
        assert.ok(place(time("mid" + step)).y > start.y + 0.02, who + " " + foot + " clears the floor");
        for (const t of [time("land" + step), time("end"), played.motion.interval.end])
          assertNear(distanceOf(place(t), goal), 0, who + " " + foot + " stays planted at " + t);
      }
    },
  });
});

const holdAfterEnd = (who: checkVaried.Who) => {
  const end = { type: "instant" as const, id: `${actOf(who)}/end` };
  const kept = { type: "kept" as const, at: end };
  return (["foot0", "foot1"] as const).map((foot) => ({
    type: "relation" as const,
    id: `${who}-rest-${foot}`,
    during: during(end, null),
    // Continue the same facing frame as the final step. The walker mounts
    // its sole by a half turn about Z, with its forward tangent along +Z.
    meet: "frames" as const,
    a: onPart("ground", "top"),
    b: facing(onPart(who, foot)),
    hold: { x: kept, y: ZERO, z: kept, turnX: ZERO, turnY: ZERO, turnZ: ZERO },
  }));
};

/** Read the two departures independently of the cycle clock and the end of the walk. */
function checkEvenPass(played: Required<IPlayedActs>, who: checkVaried.Who, varied: "step" | "load"): void {
  const act = actOf(who);
  const departure = (index: number) => {
    const name = act + "/way/beside" + index;
    const contact = played.motion.relations.find(({ statement }) => statement.path.join("/") === name);
    assert.ok(contact, name);
    assert.equal(contact.interval.start, secondOf(played, who, "begin"));
    return contact.interval.end;
  };
  const right = departure(0);
  const left = departure(1);
  const step = left - right;
  if (varied === "step") assertNear(right, 0.35, who + " fixed loading time");
  else assertNear(step, 0.5, who + " fixed step duration");
  const end = secondOf(played, who, "end");
  assertNear(end - right, 3 * step, who + " ends one step after the first pass");
  const stands = played.motion.relations.filter(({ statement }) => statement.path[0] === act && statement.path.includes("pass"));
  assert.equal(stands.length, 2);
  const parts = [null, "foot0", "foot1"];
  const passes = played.motion.instants.filter(({ statement }) =>
    statement.path[0] === act && ["rightPassed", "leftPassed"].includes(statement.path.at(-1)!));
  assert.equal(passes.length, 2);
  for (const [side, expected] of [["right", right + 2 * step], ["left", end]] as const) {
    const beat = passes.find(({ statement }) => statement.path.at(-1) === side + "Passed");
    assert.ok(beat && beat.second !== null, side);
    assert.deepEqual(beat.statement.passes, [0]);
    assertNear(beat.second, expected, who + " passes the " + side + " foot");
    const stand = stands.find(({ statement }) => statement.path.at(-1) === side + "0");
    assert.ok(stand);
    assert.deepEqual(stand.statement.passes, [0]);
    const { start, end: release } = stand.interval;
    const off = side === "right" ? right : left;
    assertNear(start - off, 0.78 * step, side + " lands before the shared 22% of the step");
    assertNear(release, beat.second, side + " passes from the cycle to the final stand");
    const index = played.motion.relations.indexOf(stand);
    const events = played.motion.events.filter(({ relation }) => relation === index);
    assert.deepEqual(events.map(({ second }) => second), [start, release]);
    assert.equal(events[1]!.kind, "end");
    const foot = side === "right" ? "foot1" : "foot0";
    const mid = played.frame(who, foot, (off + start) / 2).position;
    assert.ok(mid.y > played.frame(who, foot, 0).position.y, foot + " clears the ground");
    const final = played.frame(who, foot, end).position;
    for (const at of [start, release]) {
      for (const reading of ["left", "right"] as const) {
        const sample = played.reader.read({ second: at, side: reading });
        assert.equal(sample.relations.includes(index), at === start ? reading === "right" : reading === "left");
        assertNear(distanceOf(played.pose(who, sample)(foot).position, final), 0, foot + " keeps its landing", 0.001);
      }
    }
    // The left pass and end coincide. Their event order at that instant is immaterial.
    assertActJoins(played, who, parts, [beat.statement.path.join("/")]);
  }
  assertActJoins(played, who, parts, [act + "/end"]);
  for (const [foot, leaves, goes] of [["foot1", right, 0.16], ["foot0", left, 0.32]] as const) {
    const stood = played.frame(who, foot, 0).position;
    const goal = { ...stood, z: stood.z + goes };
    assertNear(distanceOf(played.frame(who, foot, leaves, "left").position, stood), 0, who + " " + foot + " stays until departure");
    const landed = played.frame(who, foot, end).position;
    assertNear(distanceOf(landed, goal), 0, who + " " + foot + " reaches its step", 0.003);
    assertNear(distanceOf(played.frame(who, foot, played.motion.interval.end).position, landed), 0, who + " " + foot + " holds its step", 0.001);
  }
}

describe("Even walking under a manner", (): void => {
  test("a manner draws the step duration of Walk.evenly while both feet advance by their steps", (): void => {
    checkVaried({
      seconds: 2.3,
      props: [GROUND],
      body: walker,
      numbers: {
        stepSeconds: {
          ...span(0.5, "begin", "end"),
          per: "body",
          read: (played, who) => (secondOf(played, who, "end") - 0.35) / 3,
        },
      },
      // At the upper table row the first swing runs from 0.35 to 0.78875 s.
      cut: ["begin", "end", "foot1", 0.3],
      act: (who, { stepSeconds }, stop) => [
        AutoMovieMotionWalk.evenly({
          ...stop,
          id: actOf(who),
          from: STAGE_START,
          body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
          by: "scene",
          first: "right",
          lowers: -0.035,
          shared: 0.22,
          loads: 0.35,
          step: 0.16,
          passes: 1,
          seconds: stepSeconds,
          on: "Sole",
          lifts: 0.02,
        }),
        ...holdAfterEnd(who),
      ],
      holds: (played, who) => checkEvenPass(played, who, "step"),
    });
  });

  test("a manner draws the loading time of Walk.evenSteps passed to Passage.steps while both feet advance", (): void => {
    checkVaried({
      seconds: 2.3,
      props: [GROUND],
      body: walker,
      numbers: {
        loads: {
          mean: 0.4,
          spread: 0.05,
          error: 0.001001,
          per: "body",
          read: (played, who) => secondOf(played, who, "end") - 1.5,
        },
      },
      // The same fraction of the composed passage falls inside its 0.45–0.84 s swing.
      cut: ["begin", "end", "foot1", 0.3],
      act: (who, { loads }, stop) => [
        AutoMovieMotionPassage.steps({
          ...stop,
          ...AutoMovieMotionWalk.evenSteps({
            body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
            stood: STAGE_START,
            begins: `${actOf(who)}/begin`,
            stops: `${actOf(who)}/end`,
            by: "scene",
            first: "right",
            lowers: -0.035,
            shared: 0.22,
            loads,
            step: 0.16,
            passes: 1,
            seconds: 0.5,
            on: "Sole",
            lifts: 0.02,
          }),
          id: actOf(who),
          from: STAGE_START,
        }),
        ...holdAfterEnd(who),
      ],
      holds: (played, who) => checkEvenPass(played, who, "load"),
    });
  });
});
