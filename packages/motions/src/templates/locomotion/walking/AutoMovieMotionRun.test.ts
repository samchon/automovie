import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { sum } from "../../../internal/statement/sum";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { playActs } from "../../../internal/test/staging/playActs";
import { readPlayed } from "../../../internal/test/staging/readPlayed";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionRun } from "./AutoMovieMotionRun";

const FORM = { ...AutoMovieMotionRun.FORM, first: "right" } as const;
const START = { ...FORM, from: STAGE_START, body: "a", by: "leg", leans: 0.35 } as const;
const { HALT } = AutoMovieMotionRun;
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

  test("the hips, the swinging foot and the arms go as far as the stated form", (): void => {
    const form: AutoMovieMotionRun.IForm = {
      leans: 0.5, hips: { leans: { up: -0.03, ahead: 0.08 }, stands: -0.04 }, lifts: 0.2, passes: -0.1, arms: { ahead: [30, 80, 4], back: [-20, 70, 3] },
    };
    const { beats, halted } = runHelpers.parts({ ...form, first: "right", body: "a", stood: STAGE_START, by: "leg", steps: STEPS });
    const beat = (name: string) => [...beats, ...halted({ slows: 0.1, closes: 0.2, stands: 0.3, up: -0.01 }).beats].find((one) => one.name === name) ?? assert.fail(name);
    const share = (length: unknown): unknown => typeof length === "object" && length !== null && "share" in length ? length.share : length;
    assert.equal(beat("leans").arrives, 0.5);
    const { in: lean } = beat("leans").root!;
    assert.ok(lean.type === "offset" && lean.from.type === "held");
    assert.deepEqual(lean.shift?.along?.direction, { x: 0, y: 0, z: 0.9 });
    assert.deepEqual([share(lean.shift?.y), share(lean.shift?.along?.distance)], [-0.03, 0.08]);
    for (const name of ["mid1", "slows"]) {
      assert.equal(share(beat(name).root?.place?.y), -0.04);
      const { place } = beat(name).named[0]!;
      assert.deepEqual([share(place?.y), share(place?.z)], [0.2, -0.1]);
    }
    assert.equal(share(beat("closes").root?.place?.y), -0.01);
    // As the right foot is about to land first, the left one pushes and its arm swings ahead.
    const elbows = Object.fromEntries((beat("leaves1").bends ?? []).flatMap(({ coordinate: { of, axis }, value }) => axis === "flexion" ? [[of, value]] : []));
    assert.deepEqual(elbows, { leftLowerArm: 80, rightLowerArm: 70 });
  });

  test.each([[null, 0], [{ pelvis: 5, chest: 12 }, 1]] as const)("a stop brings the chest over the hips, whether or not a step has turned it: %j", (trunk, turned): void => {
    const steps = [{ z: 0.9, turn: 10, stands: 0.22, flies: 0.12 }, { z: 1.8, turn: 20, stands: 0.22, flies: 0.12, trunk }] as const;
    const { beats, halted } = runHelpers.parts({ ...FORM, body: "a", stood: STAGE_START, by: "leg", steps });
    const facings = [...beats, ...halted(HALT).beats].flatMap(({ name, named }) => named.flatMap(({ frame, facing }) =>
      frame.type === "body" && frame.frame === "chest" ? [[name, numberOf(facing!)] as const] : []));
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
      const run = runHelpers.parts({
        ...FORM, body: "a", stood: STAGE_START, by: "scene", steps: [step(1), step(2), step(3), step(4)],
      });
      const beats = [...run.beats, ...run.halted(HALT).beats];
      for (const [name, index] of [["mid1", 1], ["mid2", 2], ["mid3", 3], ["slows", 4], ["closes", 4], ["stands", 4]] as const) {
        const root = beats.find((beat) => beat.name === name)?.root;
        assert.ok(root && root.in.type === "offset", name);
        assert.deepEqual(root.in.from, { type: "held", frame: { type: "body", body: "a" }, at: STAGE_START });
        assert.deepEqual(root.in.shift, index === changed ? { x: 0.125, z: index + 0.25 } : { x: 0, z: index });
        assert.equal(root.facing, index === changed ? 15 : 0);
      }
    }
  });

  test("runHelpers declares a forefoot flight without adding time to the stride", (): void => {
    for (const heels of [false, true]) for (const flies of [0, 0.17]) {
      const { beats } = runHelpers.parts({
        ...FORM, body: "a", stood: STAGE_START, by: "scene", heels, first: "right",
        steps: [{ x: 0.4, z: 0.6, stands: 0.2, flies }],
      });
      const air = beats.find(({ name }) => name === "air1");
      const land = beats.find(({ name }) => name === "land1")!;
      if (heels || flies === 0) {
        assert.equal(air, undefined);
        assert.equal(land.arrives, flies);
      } else {
        assert.ok(air);
        // Two equal halves of the stated flight, which the reader of the staging takes.
        const half = { type: "sum", terms: [{ value: flies, factor: 0.5 }] };
        assert.deepEqual([air.arrives, land.arrives], [half, half]);
        assert.deepEqual(air.named.map(({ frame }) => frame.type === "body" ? frame.frame : null), ["rightToePads", "leftToePads"]);
      }
      assert.equal(land.named.some(({ frame }) => frame.type === "body" && frame.frame === "rightHeel"), !heels);
    }
  });

  test.each([[0.9, 0], [0, 0], [-0.3, 0.4], [0, -0.6]])("runHelpers declares first-stride lean along (%d, %d) in the held frame", (x, z): void => {
    for (const by of ["leg", "scene"] as const) {
      const { beats } = runHelpers.parts({ ...FORM, body: "a", stood: STAGE_START, by, steps: [{ x, z, stands: 0.22, flies: 0.12 }] });
      const lean = beats[0]!.root!;
      assert.equal(lean.in.type, "offset");
      assert.equal(lean.in.from.type, "held");
      assert.deepEqual(lean.in.from.at, STAGE_START);
      assert.deepEqual(lean.in.shift?.along?.direction, { x, y: 0, z });
      assert.deepEqual(lean.place, { x: 0, y: 0, z: 0 });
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
  const gone = (place: IAutoMovieVector3, legs: number): IAutoMovieVector3 => ({ ...place, z: place.z + leg * legs });

  test.each([false, true])("a manner varies the lean while the flight and landing stay fixed, stopping %s", (stop) => {
    const { actOf, aside, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 2,
      body: (who) => aside(who, placeStrider(who)),
      numbers: { leans: span(0.35, "begin", "leans") },
      act: (who, { leans }) => {
        const props = { ...START, id: actOf(who), body: who, leans, steps: [STEPS[0]] as const, first: "left" as const, lifts: 0.12, heels: true };
        return [stop ? AutoMovieMotionRun.runAndStop({ ...props, halt: HALT }) : AutoMovieMotionRun.run(props)];
      },
      holds: (played, who) => {
        const leaves = secondOf(played, who, "leaves1");
        const land = secondOf(played, who, "land1");
        assertNear(land - leaves, STEPS[0].flies, "flight", 0.001);
        for (const part of PARTS) assert.ok(played.frame(who, part, (land + leaves) / 2).position.y > 0, part);
        const start = played.frame(who, "leftSole", 0).position;
        assertNear(distanceOf(played.frame(who, "leftSole", land).position, gone(start, STEPS[0].z)), 0, "landing");
        if (stop) {
          const stands = secondOf(played, who, "stands");
          assertNear(stands - land, 1, "stop duration", 0.001);
          const standing = played.pose(who, stands), rest = played.pose(who, 0);
          for (const part of PARTS)
            assertNear(distanceOf(standing(part).position, gone(rest(part).position, STEPS[0].z)), 0, part);
        }
      },
    });
  });

  test.each([false, true])("a sprint flies from pad to pad with both feet clear of the floor, ground present %s", (ground): void => {
    const played = playActs({
      bodies: ground ? [GROUND, strider] : [strider],
      statements: [AutoMovieMotionRun.run({ ...START, id: "runs", steps: THREE, first: "left", lifts: 0.14, swings: ["right"], trunk: AutoMovieMotionRun.TRUNK, heels: false })],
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
