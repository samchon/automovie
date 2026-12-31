import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sum } from "../../../internal/statement/sum";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationChange } from "../../../internal/test/staging/assertRelationChange";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { courseGoals } from "../../../internal/test/staging/courseGoals";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { initialFrames } from "../../../internal/test/staging/initialFrames";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { playInterrupted } from "../../../internal/test/staging/playInterrupted";
import { readPlayed } from "../../../internal/test/staging/readPlayed";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { resolveVaried } from "../../../internal/test/staging/resolveVaried";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionRun } from "./AutoMovieMotionRun";

const FORM = { ...AutoMovieMotionRun.FORM, first: "right", swings: ["left", "right"], heels: true } as const;
const START = { ...FORM, from: STAGE_START, body: "a", by: "leg", leans: 0.35 } as const;
const { HALT } = AutoMovieMotionRun;
/** A run without a stated stand counts its places from its own begin. */
const BEGIN = { type: "instant", id: "@Passage/begin" } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const STEPS = [
  { z: 0.9, stands: 0.22, flies: 0.12 },
  { z: 1.8, stands: 0.22, flies: 0.12 },
] as const satisfies readonly AutoMovieMotionRun.IStep[];

describe("Running and running to a stop", (): void => {
  test("a sprint starts from whole feet and then stands on the pads of one foot at a time and on neither in the air", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionRun.run({ ...START, id: "runs", steps: STEPS, first: "left", heels: false }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "air1", "land1", "mid1", "leaves2", "air2", "land2", "end"]);
    const [left, right] = [["leftToePads"], ["rightToePads"]];
    assert.deepEqual(beats.map(sites), [FEET, right, [], [], left, left, [], [], right, right]);
    const [stand, air] = [sum({ value: 0.22, factor: 0.5 }), sum({ value: 0.12, factor: 0.5 })];
    assert.deepEqual(beats.slice(1, -1).map(delay), [0.35, 0.22, air, air, stand, stand, air, air]);
  });

  test("a run on whole feet lifts the heel once the body is over the foot", (): void => {
    const { beats, sites } = readSupports(AutoMovieMotionRun.run({ ...START, id: "runs", steps: STEPS }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "land1", "mid1", "leaves2", "land2", "end"]);
    const last = ["leftHeel", "leftToePads"];
    assert.deepEqual(beats.map(sites), [FEET, ["leftToePads"], [], ["rightHeel", "rightToePads"], ["rightToePads"], [], last, last]);
  });

  test.each([["left", "right"], ["right", "left"]] as const)("a stop after a landing on the %s foot brings the %s one beside it within the stated second", (first, other): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionRun.runAndStop({ ...START, id: "halts", steps: [STEPS[0]], first, halt: { slows: 0.3, closes: 0.4, stands: 0.6, up: -0.01 } }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "land1", "slows", "closes", "stands", "end"]);
    const landed = [`${first}Heel`, `${first}ToePads`];
    assert.deepEqual(beats.map(sites), [FEET, [`${other}ToePads`], [], landed, landed, FEET, FEET, FEET]);
    assert.deepEqual(["slows", "closes", "stands"].map(delay), [0.3, 0.4, 0.6]);
  });

  test("each time of a run and of its stop may differ by the performer", (): void => {
    const tabled = (slow: number, fast: number) => ({ type: "table" as const, by: "skill", rows: [{ at: 0, value: slow }, { at: 1, value: fast }] });
    const [leans, stands, flies, slows, closes, still] = [tabled(0.5, 0.3), tabled(0.3, 0.2), tabled(0.08, 0.14), tabled(0.4, 0.2), tabled(0.5, 0.3), tabled(0.8, 0.4)];
    const { beats, delay } = readSupports(AutoMovieMotionRun.runAndStop({
      ...START, id: "halts", leans, steps: [{ z: 0.9, stands, flies }], heels: false, halt: { slows, closes, stands: still, up: -0.01 },
    }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "air1", "land1", "slows", "closes", "stands", "end"]);
    const half = sum({ value: flies, factor: 0.5 });
    assert.deepEqual(beats.slice(1, -1).map(delay), [leans, stands, half, half, slows, closes, still]);
  });

  test.each(["left", "right"] as const)("a sprint led by the %s foot keeps its last pivot until both heels bear at rest", (first) => {
    const other = first === "left" ? "right" : "left";
    const steps = [STEPS[0], { ...STEPS[1], x: 0.1, turn: 15 }] as const;
    const start = { ...START, first, steps, id: "sprint", heels: false };
    const moving = readSupports(assertCutDeclaration(AutoMovieMotionRun.run, start), "a");
    const stopped = readSupports(AutoMovieMotionRun.runAndStop({ ...start, halt: HALT }), "a");
    for (const beat of moving.beats.slice(0, -1))
      assert.deepEqual(stopped.sites(beat), moving.sites(beat), beat);
    assert.deepEqual(moving.sites("end"), [`${other}ToePads`]);
    assert.deepEqual(stopped.sites("slows"), [`${other}ToePads`]);
    assert.deepEqual(stopped.sites("closes"), ["leftToePads", "rightToePads"]);
    for (const beat of ["stands", "end"]) assert.deepEqual(stopped.sites(beat), FEET);
    const supports = stopped.way.statements.filter((item) => item.type === "relation").filter(({ during }) => during.to === null);
    assert.equal(supports.length, 4);
    const pivot = supports[0]!.a;
    assert.ok(pivot.type === "carried" && pivot.to.type === "offset");
    for (const { a } of supports) {
      assert.ok(a.type === "carried" && a.to.type === "offset");
      assert.deepEqual(a.to, pivot.to);
    }
  });

  test.each(["left", "right"] as const)("a halt releases only the arms entrusted to the last stride, starting on the %s", (first) => {
    const other = first === "left" ? "right" : "left";
    for (const swings of [[], [first], [other], [first, other]] as const) {
      const steps = [STEPS[0], { ...STEPS[1], swings }] as const;
      const { way } = readSupports(AutoMovieMotionRun.runAndStop({ ...START, first, id: "halts", steps, halt: HALT }), "a");
      const armsAt = (name: string) => way.statements.flatMap((goal) => {
        if (goal.type !== "goal" || goal.when.type !== "moment" || goal.when.at.type !== "instant" ||
            goal.when.at.id !== `@Passage/${name}` || goal.aim.type !== "measure" || goal.aim.measure.type !== "coordinate") return [];
        return [goal.aim.measure.coordinate.of];
      }).sort();
      const arms = (sides: readonly AutoMovieBodySide[]) => sides.flatMap((side) =>
        [`${side}UpperArm`, `${side}UpperArm`, `${side}UpperArm`, `${side}LowerArm`]).sort();
      assert.deepEqual(armsAt("leaves1"), arms(START.swings));
      assert.deepEqual(armsAt("leaves2"), arms(swings));
      assert.deepEqual(armsAt("stands"), arms(swings));
    }
  });

  test("the hips, the swinging foot and the arms go as far as the stated form", (): void => {
    const form: AutoMovieMotionRun.IForm = {
      leans: 0.5, hips: { leans: { up: -0.03, ahead: 0.08 }, stands: -0.04 }, lifts: 0.2, passes: -0.1, heelLift: 0.03, arms: { ahead: [30, 80, 4], back: [-20, 70, 3] },
    };
    const way = { ...form, id: "runs", first: "right", swings: ["left", "right"], body: "a", from: STAGE_START, by: "leg", steps: STEPS } as const;
    const course = assertCutDeclaration(AutoMovieMotionRun.runAndStop, { ...way, heels: true, halt: { slows: 0.1, closes: 0.2, stands: 0.3, up: -0.01 } });
    const { at, frame } = courseGoals(course, "a");
    const length = (share: number) => ({ type: "length", from: { type: "body", body: "a" }, to: { type: "body", body: "a", frame: "leftSole" }, share });
    const height = (share: number) => ({ type: "held", value: length(share) });
    assert.equal(readSupports(course, "a").delay("leans"), 0.5);
    const { in: lean } = frame("leans");
    assert.ok(lean.type === "offset" && lean.from.type === "held");
    assert.deepEqual(lean.shift?.along?.direction, { x: 0, y: 0, z: 0.9 });
    assert.deepEqual([lean.shift?.y, lean.shift?.along?.distance], [length(-0.03), length(0.08)]);
    for (const [name, foot] of [["mid1", "leftSole"], ["slows", "rightSole"]] as const) {
      assert.deepEqual(frame(name).hold?.y, height(-0.04));
      const { hold } = frame(name, foot);
      assert.deepEqual([hold?.y, hold?.z], [height(0.2), height(-0.1)]);
    }
    assert.deepEqual(frame("closes").hold?.y, height(-0.01));
    const elbows = Object.fromEntries(at("leaves1").flatMap(({ aim }) => {
      if (aim.type !== "measure" || aim.measure.type !== "coordinate" || aim.measure.coordinate.axis !== "flexion") return [];
      assert.equal(aim.within.least, aim.within.most);
      return [[aim.measure.coordinate.of, aim.within.least]];
    }));
    assert.deepEqual(elbows, { leftLowerArm: 80, rightLowerArm: 70 });
    const sprint = courseGoals(AutoMovieMotionRun.run({ ...way, heels: false }), "a");
    for (const [name, heel] of [["land1", "rightHeel"], ["mid1", "rightHeel"], ["land2", "leftHeel"]] as const)
      assert.deepEqual(sprint.frame(name, heel).hold?.y, height(0.03), name);
  });

  test.each([["left", 1], ["right", -1]] as const)("the %s lead sets the sign of the trunk turn and a single stride may cancel it", (first, sign) => {
    const stood = { ...STAGE_START, offset: 0.2 };
    const start = { ...START, id: "turns", from: { ...STAGE_START, offset: 0.4 }, stood, first, trunk: { pelvis: 5, chest: 11 } };
    for (const [trunk, pelvis, chest] of [[undefined, 5, 11], [null, 0, 0], [{ pelvis: 3, chest: 7 }, 3, 7]] as const) {
      const steps = [{ ...STEPS[0], turn: 10 }, { ...STEPS[1], turn: 20, ...(trunk === undefined ? {} : { trunk }) }] as const;
      for (const group of [
        AutoMovieMotionRun.run({ ...start, steps }),
        AutoMovieMotionRun.runAndStop({ ...start, steps, halt: HALT }),
      ]) {
        const { frame, frames } = courseGoals(group, "a");
        const yaw = (beat: string, part?: "chest") => {
          const aim = frame(beat, part);
          assert.deepEqual(aim.in, { type: "held", frame: { type: "body", body: "a", ...(part && { frame: part }) }, at: stood });
          assert.ok(aim.hold?.turnY?.type === "held");
          return numberOf(aim.hold.turnY.value);
        };
        assert.equal(yaw("leaves1"), sign * 5);
        assert.equal(yaw("leaves1", "chest"), sign * 11);
        assert.equal(yaw("land1"), 10 + sign * 5);
        assert.equal(yaw("leaves2"), 10 - sign * pelvis);
        assert.equal(yaw("land2"), 20 - sign * pelvis);
        if (trunk === null)
          assert.ok(frames("leaves2").every(({ frame }) => frame.type !== "body" || frame.frame !== "chest"));
        else assert.equal(yaw("leaves2", "chest"), 10 - sign * chest);
      }
    }
  });

  test.each([["left", 1], ["right", -1]] as const)("led by the %s foot, a heading from a table is one for the hips, the chest and the foothold", (first, sign) => {
    const heading = (slow: number, fast: number) => ({ type: "table" as const, by: "skill", rows: [{ at: 0, value: slow }, { at: 1, value: fast }] });
    const turns = [heading(10, 16), heading(20, 34)] as const;
    const run = AutoMovieMotionRun.run({
      ...START, id: "turns", first, trunk: { pelvis: 5, chest: 11 },
      steps: [{ ...STEPS[0], turn: turns[0] }, { ...STEPS[1], turn: turns[1] }],
    });
    const text = JSON.stringify(run);
    const uses = (value: unknown): number => text.split(JSON.stringify(value)).length - 1;
    for (const [index, turn] of turns.entries()) {
      const named = uses({ type: "shared", id: `@Passage/runStep${index}.turn`, number: turn });
      assert.ok(named > 1, `heading ${index}`);
      assert.equal(uses(turn), named, `heading ${index} outside its name`);
    }
    for (const [row, [one, two]] of ([[10, 20], [16, 34]] as const).entries()) {
      const read = resolveVaried(run, row);
      const { frame } = courseGoals(read, "a");
      const yaw = (beat: string, part?: "chest"): number => {
        const turn = frame(beat, part).hold?.turnY;
        assert.ok(turn?.type === "held", beat);
        return numberOf(turn.value);
      };
      assert.deepEqual(["leaves1", "land1", "mid1", "leaves2", "land2"].map((beat) => yaw(beat)),
        [sign * 5, one + sign * 5, one, one - sign * 5, two - sign * 5]);
      assert.deepEqual([yaw("leaves1", "chest"), yaw("leaves2", "chest")], [sign * 11, one - sign * 11]);
      for (const [beat, turned] of [["land1", one], ["land2", two]] as const) {
        const stands = readSupports(read, "a").way.statements.flatMap((stand) => {
          if (stand.type !== "relation" || stand.during.from.type !== "instant" || stand.during.from.id !== `@Passage/${beat}`) return [];
          assert.ok(stand.a.type === "carried" && stand.a.to.type === "offset");
          return [stand.a.to.by.rotation.turns?.map(({ axis, degrees }) => [axis, numberOf(degrees)])];
        });
        // The heel and the toe pads of the foot that lands.
        assert.deepEqual(stands, [[["y", turned]], [["y", turned]]], beat);
      }
    }
  });

  test.each([[null, 0], [{ pelvis: 5, chest: 12 }, 1]] as const)("a stop brings the chest over the hips, whether or not a step has turned it: %j", (trunk, turned): void => {
    const steps = [{ z: 0.9, turn: 10, stands: 0.22, flies: 0.12 }, { z: 1.8, turn: 20, stands: 0.22, flies: 0.12, trunk }] as const;
    const course = AutoMovieMotionRun.runAndStop({ ...START, id: "runs", steps, halt: HALT });
    const { frames } = courseGoals(course, "a");
    const facings = readSupports(course, "a").beats.flatMap((name) => frames(name).flatMap(({ frame, hold }) => {
      if (frame.type !== "body" || frame.frame !== "chest") return [];
      assert.ok(hold?.turnY?.type === "held");
      return [[name, numberOf(hold.turnY.value)] as const];
    }));
    assert.equal(facings.length, turned + 1);
    assert.deepEqual(facings.at(-1), ["stands", 20]);
  });

  test.each([8, 16])("each of %i strides supplies its timing and place once through the final stop", (count) => {
    for (const halt of [false, true]) {
      const reads = Array.from({ length: count }, () => ({ x: 0, z: 0, turn: 0, stands: 0 }));
      const step = (i: number) => {
        const row = reads[i - 1]!;
        return {
          get x() { ++row.x; return 0; },
          get z() { ++row.z; return i; },
          get turn() { ++row.turn; return i === count ? 20 : 0; },
          get stands() { ++row.stands; return i === count ? 0.5 : 0.25; },
          flies: 0.125,
        };
      };
      const props = { ...START, id: "runs", steps: [step(1), ...Array.from({ length: count - 1 }, (_, i) => step(i + 2))] as const };
      const act = halt ? AutoMovieMotionRun.runAndStop({ ...props, halt: HALT }) : AutoMovieMotionRun.run(props);
      const { beats, delay, sites } = readSupports(act, "a");
      assert.equal(beats.at(-2), halt ? "stands" : "land" + count);
      assert.deepEqual(sites("land" + count), ["leftHeel", "leftToePads"]);
      const half = { type: "sum", terms: [{ value: 0.5, factor: 0.5 }] };
      assert.deepEqual([delay("mid" + (count - 1)), delay("leaves" + count)], [half, half]);
      for (const row of reads) assert.deepEqual(row, { x: 1, z: 1, turn: 1, stands: 1 });
    }
  });

  test("only the displaced stride moves its midstance or stop in the starting frame", () => {
    for (const changed of [1, 2, 3, 4]) {
      const step = (i: number) => ({
        x: changed === i ? 0.125 : 0, z: changed === i ? i + 0.25 : i,
        turn: changed === i ? 15 : 0, stands: 0.25, flies: 0.125,
      });
      const run = AutoMovieMotionRun.runAndStop({
        ...START, id: "runs", by: "scene", steps: [step(1), step(2), step(3), step(4)], halt: HALT,
      });
      const { frame } = courseGoals(run, "a");
      for (const [name, index] of [["mid1", 1], ["mid2", 2], ["mid3", 3], ["slows", 4], ["closes", 4], ["stands", 4]] as const) {
        const root = frame(name);
        assert.ok(root && root.in.type === "offset", name);
        assert.deepEqual(root.in.from, { type: "held", frame: { type: "body", body: "a" }, at: BEGIN });
        assert.deepEqual(root.in.shift, index === changed ? { x: 0.125, z: index + 0.25 } : { x: 0, z: index });
        assert.deepEqual(root.hold?.turnY, { type: "held", value: index === changed ? 15 : 0 });
      }
    }
  });

  test.each(["left", "right"] as const)("led by the %s foot, a drawn last stride and a drawn form are one for the flight, the landing and the stop", (first): void => {
    const act = AutoMovieMotionRun.runAndStop({
      ...START, id: "halts", first, heels: false, halt: HALT,
      steps: [STEPS[0], { x: drawnAbout(0.1), z: drawnAbout(1.8), turn: drawnAbout(15), stands: 0.22, flies: 0.12 }],
      hips: { ...START.hips, stands: drawnAbout(-0.04) }, lifts: drawnAbout(0.2), passes: drawnAbout(-0.11), heelLift: drawnAbout(0.03),
      trunk: { pelvis: drawnAbout(5), chest: drawnAbout(11) },
    });
    assert.deepEqual(sharedDraws(act), new Map([
      [0.1, "@Passage/runStep1.x"], [1.8, "@Passage/runStep1.z"], [15, "@Passage/runStep1.turn"],
      [-0.04, "@Passage/runHeight"], [0.2, "@Passage/runLift"], [-0.11, "@Passage/runPass"], [0.03, "@Passage/runHeel"],
      [5, "@Passage/runTrunk.pelvis"], [11, "@Passage/runTrunk.chest"],
    ]));
  });

  test("a run declares a forefoot flight without adding time to the stride", (): void => {
    for (const heels of [false, true]) for (const flies of [0, 0.17]) {
      const run = AutoMovieMotionRun.run({
        ...START, id: "runs", by: "scene", heels, first: "right",
        steps: [{ x: 0.4, z: 0.6, stands: 0.2, flies }],
      });
      const { beats, way, delay } = readSupports(run, "a");
      const { frames } = courseGoals(run, "a");
      if (heels || flies === 0) {
        assert.ok(!beats.includes("air1"));
        if (flies === 0) {
          const land = run.statements.find((one) => one.id === "land1");
          assert.ok(land?.type === "instant");
          assert.deepEqual(land.bounds, [{ after: { type: "instant", id: "@Passage/leaves1" }, least: 0, most: 0 }]);
        } else assert.equal(delay("land1"), flies);
      } else {
        assert.ok(beats.includes("air1"));
        const half = { type: "sum", terms: [{ value: flies, factor: 0.5 }] };
        assert.deepEqual([delay("air1"), delay("land1")], [half, half]);
        assert.deepEqual(frames("air1").map(({ frame }) => frame.type === "body" ? frame.frame : null), ["rightToePads", "leftToePads"]);
      }
      assert.equal(frames("land1").some(({ frame }) => frame.type === "body" && frame.frame === "rightHeel"), !heels);
      assert.ok(way.statements.every((one) => one.type !== "base"));
    }
  });

  test.each([[0.9, 0], [0, 0], [-0.3, 0.4], [0, -0.6]])("a run declares first-stride lean along (%d, %d) in the held frame", (x, z): void => {
    for (const by of ["leg", "scene"] as const) {
      const run = AutoMovieMotionRun.run({ ...START, id: "runs", by, steps: [{ x, z, stands: 0.22, flies: 0.12 }] });
      const lean = courseGoals(run, "a").frame("leans");
      assert.equal(lean.in.type, "offset");
      assert.equal(lean.in.from.type, "held");
      assert.deepEqual(lean.in.from.at, BEGIN);
      assert.deepEqual(lean.in.shift?.along?.direction, { x, y: 0, z });
      for (const axis of ["x", "y", "z"] as const)
        assert.deepEqual(lean.hold?.[axis], { type: "held", value: 0 });
      const distance = lean.in.shift?.along?.distance;
      assert.ok(typeof distance === "object" && distance.type === "length");
      assert.equal(distance.share, FORM.hips.leans.ahead);
      const up = lean.in.shift?.y;
      assert.ok(typeof up === "object" && up.type === "length");
      assert.equal(up.share, FORM.hips.leans.up);
    }
  });
});

describe("What a body on two legs does of it", (): void => {
  useStageCompiler();
  const strider = placeStrider("a");
  const THREE = [...STEPS, { z: 2.7, stands: 0.22, flies: 0.12 }] as const;
  const PARTS = ["leftHeel", "leftToePads", "leftSole", "rightHeel", "rightToePads", "rightSole"];
  const sideOf = (first: AutoMovieBodySide, step: number): AutoMovieBodySide => (step % 2 === 1 ? first : first === "left" ? "right" : "left");
  // The rest frame of the left sole is 90 mm beside, 900 mm below and 30 mm ahead of the hips.
  const leg: number = Math.sqrt(0.09 * 0.09 + 0.9 * 0.9 + 0.03 * 0.03);
  const gone = (place: IAutoMovieVector3, legs: number, span = leg): IAutoMovieVector3 => ({ ...place, z: place.z + span * legs });

  test.each([false, true])("a manner varies the lean while the flight and landing stay fixed, stopping %s", (stop) => {
    const { actOf, aside, secondOf, span } = checkVaried;
    const other = placeAthlete("beside", "m-average", "feet");
    assert.ok(other.start);
    // Read the second runner's straight leg independently of the bent starting pose.
    const restPose = initialFrames({ ...other, start: { ...other.start, values: [] } });
    const otherLeg = distanceOf(restPose(null).position, restPose("leftSole").position);
    assert.notEqual(otherLeg, leg);
    checkVaried({
      seconds: 2,
      body: (who) => aside(who, who === "named" ? placeStrider(who) : other),
      numbers: { leans: span(0.35, "begin", "leans") },
      cut: ["leaves1", "land1", "leftToePads"],
      act: (who, { leans }, interruption) => {
        const props = { ...START, ...interruption, id: actOf(who), body: who, leans, steps: [STEPS[0]] as const, first: "left" as const, lifts: 0.12, heels: true };
        return [stop ? AutoMovieMotionRun.runAndStop({ ...props, halt: HALT }) : AutoMovieMotionRun.run(props)];
      },
      holds: (played, who) => {
        const leaves = secondOf(played, who, "leaves1");
        const land = secondOf(played, who, "land1");
        const beats = ["leans", "leaves1", "land1", ...(stop ? ["slows", "closes", "stands"] : []), "end"];
        assertCourseJoins(played, who, [null, ...PARTS], beats.map((name) => `${actOf(who)}/${name}`));
        assertNear(land - leaves, STEPS[0].flies, "flight", 0.001);
        assertSupportRate(played, who, "rightToePads", actOf(who) + "/leaves1", "leaves");
        assertSupportRate(played, who, "leftToePads", actOf(who) + "/land1", "lands");
        for (const part of PARTS) assert.ok(played.frame(who, part, (land + leaves) / 2).position.y > 0, part);
        const start = played.frame(who, "leftSole", 0).position;
        const length = who === "named" ? leg : otherLeg;
        assertNear(distanceOf(played.frame(who, "leftSole", land).position, gone(start, STEPS[0].z, length)), 0, "landing");
        if (stop) {
          const stands = secondOf(played, who, "stands");
          assertNear(stands - land, 1, "stop duration", 0.001);
          const standing = played.pose(who, stands), rest = played.pose(who, 0);
          for (const part of PARTS)
            assertNear(distanceOf(standing(part).position, gone(rest(part).position, STEPS[0].z, length)), 0, part);
        }
      },
    });
  });

  test.each([false, true])("a cut in flight removes the planned landing and any later stop, stopping %s", (stop) => {
    const start = {
      ...START, id: "runs", until: { type: "instant", id: "cut" },
      first: "left", steps: [STEPS[0]], lifts: 0.12, heels: true,
    } as const;
    const run = stop ? AutoMovieMotionRun.runAndStop({ ...start, halt: HALT }) : AutoMovieMotionRun.run(start);
    const played = playInterrupted(run, [strider], "a", "leftToePads", 0.63, []);
    assertNear(played.second("runs/leaves1"), 0.57, "the push is complete before the cut");
    const pads = ["runs/way/touch3"];
    assertRelationChange(played, played.second("runs/leans"), [0, 1, 2, 3].map((i) => "runs/way/touch" + i), pads);
    assertRelationChange(played, played.second("runs/leaves1"), pads, []);
    assertNear(played.second("runs/land1"), 0.69, "the intended landing stays on the clock");
    assertRelationChange(played, played.second("runs/land1"), [], []);
    if (stop) {
      assertNear(played.second("runs/slows"), 0.89, "planned deceleration");
      assertNear(played.second("runs/closes"), 1.14, "planned trailing step");
      assertRelationChange(played, played.second("runs/closes"), [], []);
    }
    assertNear(played.second("runs/end"), stop ? 1.69 : 0.69, "planned recovery");
    for (const part of PARTS) assert.ok(played.frame("a", part, 0.63, "left").position.y > 0, part);
  });

  test.each([false, true])("a sprint flies from pad to pad with both feet clear of the floor, ground present %s", (ground): void => {
    const played = playActs({
      bodies: ground ? [GROUND, strider] : [strider],
      statements: [AutoMovieMotionRun.run({ ...START, id: "runs", steps: THREE, first: "left", lifts: 0.14, heelLift: 0.07, swings: ["right"], trunk: AutoMovieMotionRun.TRUNK, heels: false })],
    });
    const order = ["leans", "leaves1", "land1", "leaves2", "land2", "leaves3", "land3", "end"].map((name) => played.second(`runs/${name}`));
    assert.ok(order.every((second, index) => index === 0 || second >= order[index - 1]!), JSON.stringify(order));
    assertNear(order[0]!, 0.35, "leans duration");
    assertNear(played.frame("a", null, 0).position.z, 0, "the lean starts at the stated position");
    const low: { readonly part: string; readonly second: number; readonly height: number }[] = [];
    for (const [index, { flies }] of THREE.entries()) {
      const step: number = index + 1;
      const [off, land] = [played.second(`runs/leaves${step}`), played.second(`runs/land${step}`)];
      assertNear(land - off, flies, `flight ${step} lasts as stated`, 0.001);
      const [lands, leaves] = [sideOf("left", step), sideOf("left", step + 1)];
      const pads = `${lands}ToePads`;
      assertSupportRate(played, "a", leaves + "ToePads", "runs/leaves" + step, "leaves");
      assertSupportRate(played, "a", pads, "runs/land" + step, "lands");
      const landing = played.frame("a", pads, land).position;
      if (step === 1) assert.ok(landing.z > played.frame("a", "rightToePads", land).position.z + 0.3, "the left foot lands ahead");
      const air = played.pose("a", (off + land) / 2);
      if (step === 2) {
        assert.ok(air("leftSole").position.y > 0.03 && air("rightSole").position.y > 0.03, "both soles are airborne");
      }
      assertNear(played.frame("a", `${leaves}ToePads`, off, "left").position.y, 0, `${leaves} pushes off at step ${step}`);
      assertNear(distanceOf(landing, gone(played.frame("a", pads, 0).position, 0.9 * step)), 0, `${pads} on foothold ${step}`);
      for (const second of step < 3 ? [land, played.second(`runs/mid${step}`)] : [land]) {
        const height = played.frame("a", `${lands}Heel`, second).position.y;
        if (height <= 0) low.push({ part: `${lands}Heel`, second, height });
      }
      // Sample every millisecond of flight. A clear midpoint can hide a toe crossing the floor just after release or just before touchdown.
      const toes = ["leftToePads", "rightToePads"].map((part) => ({ part, height: Infinity, second: off }));
      const milliseconds = Math.ceil(1000 * (land - off));
      for (let tick = 1; tick < milliseconds; ++tick) {
        const second = off + tick / 1000;
        const at = second === (off + land) / 2 ? air : played.pose("a", second);
        for (const toe of toes) {
          const height = at(toe.part).position.y;
          if (height < toe.height) {
            toe.height = height;
            toe.second = second;
          }
        }
      }
      for (const toe of toes) {
        if (toe.height < -0.001) low.push(toe);
        assert.ok(air(toe.part).position.y > 0, `${toe.part} is up half way through flight ${step}`);
      }
      assertNear(distanceOf(played.frame("a", null, land, "left").position, played.frame("a", null, land).position), 0, `continuity at landing ${step}`, 0.005);
    }
    assert.deepEqual(low, [], "the heels stay lifted and the toes clear the floor");
    const beats = ["leans", "leaves1", "air1", "land1", "mid1", "leaves2", "air2", "land2", "mid2", "leaves3", "air3", "land3", "end"];
    assertCourseJoins(played, "a", [null, ...PARTS], beats.map((name) => `runs/${name}`));
  });

  test.each([["left", 1, false], ["right", 1, false], ["right", 3, false], ["right", 3, true]] as const)(
    "a run landing on the %s foot stops on both feet after %d steps, ground present %s", (first, count, ground): void => {
    const [step, ...others] = THREE.slice(0, count);
    const played = playActs({
      bodies: ground ? [GROUND, strider] : [strider],
      statements: [AutoMovieMotionRun.runAndStop({ ...START, id: "halts", steps: [step!, ...others], first, lifts: 0.12, heels: true, halt: HALT })],
    });
    const [land, stands] = [played.second(`halts/land${count}`), played.second("halts/stands")];
    assertNear(stands - land, 1, "stop duration", 0.05);
    assertNear(played.second("halts/end"), stands, "ends standing");
    assertSupportRate(played, "a", sideOf(first, count) + "ToePads", "halts/land" + count, "lands");
    assertSupportRate(played, "a", sideOf(first, count + 1) + "ToePads", "halts/closes", "lands");
    const strides = count === 1 ? ["leaves1", "land1"] : [
      "leaves1", "land1", "mid1", "leaves2", "land2", "mid2", "leaves3", "land3",
    ];
    assertCourseJoins(played, "a", [null, ...PARTS], ["leans", ...strides, "slows", "closes", "stands", "end"].map((name) => `halts/${name}`));
    checkStop(played, land, stands, count);
  });

  function checkStop(source: ReturnType<typeof playActs>, land: number, stands: number, count: number): void {
    const reads: [number, string][] = [];
    const played = readPlayed({
      motion: source.motion, report: source.report,
      reader: {
        read(at) {
          reads.push([at.second, at.side ?? "right"]);
          return source.reader.read(at);
        },
        batch: (at) => source.reader.batch(at),
      },
    });
    assertNear(distanceOf(played.frame("a", null, land, "left").position, played.frame("a", null, land).position), 0, "continuity from last landing into stop", 0.005);
    const rest = played.pose("a", 0);
    const standing = { left: played.pose("a", stands, "left"), right: played.pose("a", stands, "right") };
    for (const part of PARTS)
      for (const side of ["left", "right"] as const)
        assertNear(distanceOf(standing[side](part).position, gone(rest(part).position, 0.9 * count)), 0, `${part} at rest on the ${side}`, 0.03);
    assert.deepEqual(reads, [[land, "left"], [land, "right"], [0, "right"], [stands, "left"], [stands, "right"]]);
  }

  test("Group kneeling and running assertions by exact sample time and side", () => {
    const source = playActs({ seconds: 2, gravity: 0, bodies: [strider], statements: [] });
    checkStop(source, 1, 2, 0);
    const { reader } = source;
    assert.throws(() => checkStop({ ...source, reader: {
      batch: (at) => reader.batch(at),
      read(at) {
        const sample = reader.read(at);
        const body = sample.bodies[0]!;
        assert.ok(body.type === "present");
        if (at.second === 1 && at.side === "left") body.frames[0] = body.frames[0]! + 0.02;
        return sample;
      },
    } }, 1, 2, 0), /continuity/);
  });
});
