import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { UNSTATED } from "../../statement/UNSTATED";
import { onPart } from "../../statement/onPart";
import { GROUND } from "./GROUND";
import { STAGE_START } from "./STAGE_START";
import { drawActs } from "./drawActs";
import { placeWalker } from "./placeWalker";
import { stageWork } from "./stageWork";
import { walkerHips } from "./walkerHips";
import { worldAt } from "./worldAt";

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
