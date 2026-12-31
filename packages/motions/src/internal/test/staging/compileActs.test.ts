import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { UNSTATED } from "../../statement/UNSTATED";
import { onPart } from "../../statement/onPart";
import { GROUND } from "./GROUND";
import { STAGE_START } from "./STAGE_START";
import { assertPositionWish } from "./assertPositionWish";
import { drawActs } from "./drawActs";
import { placeBox } from "./placeBox";
import { placeWalker } from "./placeWalker";
import { stageWork } from "./stageWork";
import { walkerHips } from "./walkerHips";
import { worldAt } from "./worldAt";

for (const count of [4, 8]) {
  test.each([0, 0.25])(`bringing a parcel among ${count} boxes at %d m/s prepares only new clearance shapes`, (speed) => {
    const workByPlay: { rigs: number; bodies: number; widths: number[] }[] = [];
    let calls = 0;
    let width: number | undefined;
    const open = () => new AutoMovieCompiler(stageWork.options({
      observe({ name, type }, close) {
        ++calls;
        const play = workByPlay.at(-1);
        if (!play) return;
        if (name === "stagingCompilation.clearanceAssembly" && type === "execute") {
          assert.equal(width, undefined);
          width = 0;
          close?.(() => {
            assert.ok(width !== undefined);
            play.widths.push(width);
            width = undefined;
          });
        }
        if (name === "stagingCompilation.rigClearance" && (type === "execute" || type === "reuse")) {
          if (type === "execute") ++play.rigs;
          if (width !== undefined) ++width;
        }
        if (name === "stagingCompilation.clearanceBodies" && type === "execute") ++play.bodies;
      },
    }));
    const session = open();
    const previous = stageWork.current();
    const parcel = (id: string, x: number) => {
      const { rig } = placeBox({
        id, half: { x, y: 0.125, z: 0.125 }, mass: 1, at: { x: 0, y: 1, z: 0 },
      });
      assert.ok(rig.type === "rig");
      return rig;
    };
    const small = parcel("small", 0.125);
    const large = parcel("large", 0.5);
    const bring = AutoMovieMotionReach.bring({
      id: "bring", from: STAGE_START, end: onPart("parcel0"), target: worldAt({ x: 0, y: 1, z: 0.25 }),
      arrives: 1, stance: UNSTATED,
    });
    const run = (compiler: AutoMovieCompiler, wide: boolean) => {
      let preparations = 0;
      const work = stageWork(({ phase }) => {
        if (phase === "prepare reader") ++preparations;
      }, () => 0);
      stageWork.bind(work);
      const build = { rigs: 0, bodies: 0, widths: new Array<number>() };
      workByPlay.push(build);
      const { played, errors, warnings } = drawActs({
        compiler, seconds: 1, gravity: 0, clearance: { margin: 0.01 }, statements: [bring],
        declarations: [small, large],
        bodies: Array.from({ length: count }, (_, i) => ({
          id: "parcel" + i, rig: { type: "reference", target: "rig", id: wide && i === count - 1 ? large.id : small.id },
          start: {
            in: { type: "world" },
            velocity: { linear: { x: 0, y: 0, z: i === 0 ? speed : 0 } },
            place: { position: { x: i * 2, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        })),
      });
      assert.deepEqual(errors, []);
      const compiled = calls;
      const samples = () => work.totals().sample ?? 0;
      assert.equal(played.second("bring/begin"), 0);
      assert.equal(played.second("bring/arrival"), 1);
      assert.equal(played.second("bring/end"), 1);
      assert.deepEqual([preparations, samples()], [0, 0]);
      const last = "parcel" + (count - 1);
      const finish = played.frame("parcel0", null, 1);
      // With no support or force a wish alone cannot accelerate the parcel.
      assert.ok(Math.abs(finish.position.z - speed) <= 0.001);
      assert.deepEqual(warnings.map(({ kind, severity, value }) => [kind, severity, value]), speed === 0 ? [["missed", "warning", 0.25]] : []);
      if (speed === 0) {
        const arrival = played.report.statements.find(({ statement }) => statement.path.join("/") === "bring/way/arrives");
        assert.ok(arrival?.wish);
        assert.deepEqual(arrival.answers.map(({ part }) => part), ["x", "y", "z"]);
        for (const { interval } of arrival.answers) assert.deepEqual(interval, { start: 1, end: 1 });
        assert.match(warnings[0]!.reason, /bring\/way\/arrives/);
        const misses = arrival.answers.filter(({ outcome }) => outcome.type !== "met");
        assert.equal(misses.length, 1);
        const { part, outcome } = misses[0]!;
        assert.equal(part, "z");
        // With zero initial speed, no gravity and no outside contact, the centre cannot move.
        assert.ok(outcome.type === "nearest" || outcome.type === "impossible");
        assert.equal(outcome.remains.unit, "m");
        assert.equal(outcome.remains.value, warnings[0]!.value);
        assert.ok(Math.abs(outcome.remains.value - (0.25 - finish.position.z)) <= 0.001);
      } else assertPositionWish(played, "bring/way/arrives", 1);
      // One prepared shape can serve several occurrences. All their placements and
      // extents must survive the edit, its undo and replay in a fresh compiler.
      assert.equal(played.motion.bodies.length, count);
      for (const [i, { id, rig }] of played.motion.bodies.entries()) {
        assert.equal(id, "parcel" + i);
        const hull = rig.rig.links[0]?.solids[0];
        assert.ok(hull?.kind === "box");
        assert.deepEqual(hull.halfExtents, { x: wide && i === count - 1 ? 0.5 : 0.125, y: 0.125, z: 0.125 });
        const point = played.frame(id, null, 1).position;
        assert.equal(point.x, i * 2);
        assert.equal(point.y, 1);
        if (i !== 0) assert.equal(point.z, 0);
      }
      const neighbour = played.frame(last, null, 1);
      assert.equal(neighbour.position.x, (count - 1) * 2);
      assert.deepEqual([preparations, samples()], [1, 1]);
      const middle = played.frame("parcel0", null, 0.5);
      assert.ok(Math.abs(middle.position.z - speed * 0.5) <= 0.001);
      assert.deepEqual(played.frame("parcel0", null, 1), finish);
      assert.deepEqual([preparations, samples(), calls], [1, 3, compiled]);
      previous?.mark("parcel clearance", { count, wide, build, preparations, counts: work.totals() });
      return { motion: played.motion, report: played.report, middle, finish, neighbour, errors, warnings };
    };
    try {
      const first = run(session, false);
      assert.deepEqual(run(session, false), first);
      const edited = run(session, true);
      assert.notEqual(edited.motion.digest, first.motion.digest);
      assert.deepEqual(run(session, false), first);
      for (const wide of [true, false]) {
        const fresh = open();
        try {
          assert.deepEqual(run(fresh, wide), wide ? edited : first);
        } finally {
          fresh.close();
        }
      }
      const repeated = { rigs: 0, bodies: 0, widths: [] };
      // Each distinct shape is looked up once, however many parcels share it.
      const start = { rigs: 1, bodies: 1, widths: [1] };
      const mixed = { ...start, widths: [2] };
      assert.deepEqual(workByPlay, [start, repeated, mixed, repeated, { ...mixed, rigs: 2 }, start], JSON.stringify(workByPlay));
    } finally {
      stageWork.bind(previous);
      session.close();
    }
  });
}

test("a supported lean reuses an unchanged play and keeps the same report through a side change", (): void => {
  const active: IAutoMovieCompilerExecution[] = [];
  const events: IAutoMovieCompilerExecution[] = [];
  let peak = 0;
  let nestedPoses = 0;
  const pose = "stagingCompilation.pose";
  const previous = stageWork.current();
  const open = () => new AutoMovieCompiler(stageWork.options({
    observe(event, onComplete) {
      events.push(event);
      if (event.type !== "execute" && event.type !== "service") return;
      if (event.name === pose && active.some((one) => one.name === pose)) ++nestedPoses;
      active.push(event);
      peak = Math.max(peak, active.length);
      onComplete?.(() => { assert.equal(active.pop(), event); });
    },
  }));
  stageWork.bind(stageWork(() => {}, () => 0));
  const compiler = open();
  const run = (z: number, session: AutoMovieCompiler = compiler) => {
    let preparations = 0;
    const work = stageWork(({ phase }) => {
      if (phase === "prepare reader") ++preparations;
    }, () => 0);
    stageWork.bind(work);
    const id = "platform";
    const height = 0.52;
    const end = { type: "instant", id: "leans/end" } as const;
    const lean = AutoMovieMotionReach.bring({
      id: "leans", from: STAGE_START, end: onPart(id), target: worldAt({ x: 0, y: height, z }),
      arrives: 1, stays: 0.5, stance: {
        ...UNSTATED, balanced: [id],
        bearings: walkerHips(4).map((position, leg) => ({
          type: "on" as const, end: onPart(id, "foot" + leg), since: STAGE_START, until: end,
          on: { type: "offset" as const, from: onPart("ground", "top"), by: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        })),
      },
    });
    const { played, errors, warnings } = drawActs({
      compiler: session, seconds: 1.5, bodies: [GROUND, placeWalker({ id, legs: 4, height, speed: 0 })], statements: [lean],
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(active, []);
    const motionEvents = events.splice(0);
    const counted = motionEvents.filter(({ name }) => name === pose);
    const samples = () => work.totals().sample ?? 0;
    assert.equal(played.second(end.id), 1.5);
    assert.deepEqual([preparations, samples()], [0, 0]);
    const frame = played.frame(id, null, 1.2);
    assert.deepEqual([preparations, samples()], [1, 1]);
    assert.deepEqual(played.frame(id, null, 1.2), frame);
    assert.equal(samples(), 1);
    const arrival = (side: "left" | "right") => {
      const root = played.frame(id, null, 1, side);
      const knee = played.value(id, "knee0", 1, "bend", side);
      return { root, knee };
    };
    const left = arrival("left");
    assert.equal(samples(), 2);
    const right = arrival("right");
    assert.equal(samples(), 3);
    assert.deepEqual(played.frame(id, null, 1.2), frame);
    assert.deepEqual([preparations, samples()], [1, 4]);
    previous?.mark("supported lean", { z, preparations, peak, counts: work.totals() });
    assert.deepEqual(events, []);
    const balance = played.report.statements.find(({ statement }) => statement.path.join("/") === "leans/balance");
    assert.ok(balance?.answers.some(({ interval, outcome }) => interval.start <= 1.2 && interval.end >= 1.2 && outcome.type === "met"));
    assert.ok(frame.position.z / z > 0);
    return {
      output: { motion: played.motion, report: played.report, frame, left, right, errors, warnings },
      calls: {
        requests: counted.length,
        executed: counted.filter(({ type }) => type === "execute").length,
        reused: counted.filter(({ type }) => type === "reuse").length,
        verified: counted.filter(({ type }) => type === "verify").length,
        entries: [...new Set(motionEvents.map(({ entry, revision }) => entry + "/" + revision))],
      },
    };
  };

  try {
    const first = run(0.12);
    const same = run(0.12);
    const changed = run(-0.12);
    const back = run(0.12);
    assert.deepEqual(same.output, first.output);
    assert.notEqual(changed.output.motion.digest, first.output.motion.digest);
    assert.deepEqual(back.output, first.output);
    for (const [z, expected] of [[-0.12, changed], [0.12, back]] as const) {
      const fresh = open();
      try {
        assert.deepEqual(run(z, fresh).output, expected.output);
      } finally {
        fresh.close();
      }
    }
    const counts = [first.calls, same.calls, changed.calls, back.calls];
    assert.ok(peak > 0 && nestedPoses === 0 && first.calls.executed > 0 &&
      same.calls.executed === 0 && changed.calls.executed > 0 && back.calls.executed === 0,
    JSON.stringify({ counts, peak, nestedPoses }));
  } finally {
    stageWork.bind(previous);
    compiler.close();
  }
});
