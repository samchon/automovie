import { AutoMovieArchetypePotteryWheel } from "@automovie/archetypes";
import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { placedRig } from "../../../internal/test/motions/placedRig";
import { AutoMovieMotionFixture } from "./AutoMovieMotionFixture";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.reuse.test.ts",
  line: 24, column: 31,
};

test("a wheel push reuses its plan across reads and edits outside the selected performance", () => {
  const work: IAutoMovieCompilerExecution[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => work.push(event) });
  onTestFinished(() => compiler.close());
  const wheel = movementModel(AutoMovieArchetypePotteryWheel.create({ id: "wheel", location }));
  function film(id: string, degrees: number): IAutoMovieMotionPerformance {
    const performer = placedRig(location, "potter", wheel, 2);
    const action = performer.actions[0]!;
    return {
      id, location, type: "performance",
      performers: [{
        ...performer,
        actions: [{
          ...action,
          bindings: [{
            type: "movement", name: "rig",
            value: {
              ...AutoMovieMotionFixture.turntable({
                model: wheel.reference, placement: movementRig.ORIGIN, spindle: "head",
                push: { type: "minimum-jerk", start: 0, end: 2, from: 0, to: degrees },
                release: 1,
              }),
              end: 2,
            },
          }],
        }],
      }],
    };
  }
  const submitted = compiler.replace([wheel.declaration, film("first", 90), film("second", 120)]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  function prepare(): IAutoMoviePerformanceReader {
    const reader = compiler.motion.author.prepare("first", { performers: ["potter"] });
    if (!reader.success) assert.fail(JSON.stringify(reader.errors));
    return reader.value;
  }
  function head(reader: IAutoMoviePerformanceReader, second: number): number {
    const sample = readPerformance(reader, second);
    const [subject] = sample.performers;
    assert.ok(subject && subject.id === "potter");
    assert.deepEqual(subject.frames, []);
    assert.deepEqual(subject.surfaces, []);
    assert.deepEqual(sample.shapes, []);
    const travel = subject.travel.find(({ joint }) => joint === "head");
    assert.ok(travel && travel.unit === "deg");
    return travel.value;
  }
  const original = prepare();
  assert.ok(work.some(({ type, name }) => type === "execute" && name === "motion.performance"));
  work.length = 0;
  for (const second of [1, 0, 0.5, 1, 0.5, 0]) {
    const angle = head(original, second);
    assert.ok(Math.abs(angle - (second === 0 ? 0 : second === 1 ? 45 : 9.31640625)) < 1e-9);
  }
  assert.equal(work.filter(({ type }) => type === "execute").length, 0);
  const unrelated = compiler.update(film("second", 150));
  if (!unrelated.success) assert.fail(JSON.stringify(unrelated.errors));
  assert.equal(head(prepare(), 1), 45);
  assert.ok(work.some(({ type, name }) => type === "reuse" && name === "motion.performance"));
  assert.ok(!work.some(({ type, name }) => type === "execute" && name === "motion.performance"));
  const missing = compiler.motion.author.prepare("first", { performers: ["missing"] });
  assert.ok(!missing.success);
  assert.equal(head(prepare(), 1), 45);
  work.length = 0;
  const edited = compiler.update(film("first", 60));
  if (!edited.success) assert.fail(JSON.stringify(edited.errors));
  assert.equal(head(prepare(), 1), 30);
  assert.equal(head(original, 1), 45);
  assert.ok(work.some(({ type, name }) => type === "execute" && name === "motion.performance"));
});
