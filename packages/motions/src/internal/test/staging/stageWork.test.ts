import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { measured } from "../../statement/measured";
import { onPart } from "../../statement/onPart";
import { GROUND } from "./GROUND";
import { STAGE_START } from "./STAGE_START";
import { drawActs } from "./drawActs";
import { stageWork } from "./stageWork";
import { withStageCompiler } from "./withStageCompiler";

test("suite, fresh and standalone plays keep the same findings and samples with Node brand checks", () => {
  const previous = stageWork.current();
  const wish = measured("height", STAGE_START, {
    type: "distance", from: onPart("ground", "top"), to: onPart("ground", "bottom"),
  }, { least: 2 });
  const input = { bodies: [GROUND], seconds: 1, statements: [{ ...wish, required: true }] };
  const read = ({ played, errors, warnings }: ReturnType<typeof drawActs>) => ({
    motion: played.motion, report: played.report, errors, warnings,
    sample: played.reader.read({ second: 0.5, side: "left", rates: true }),
  });
  const baseline = new AutoMovieCompiler();
  try {
    stageWork.bind();
    const expected = read(drawActs({ ...input, compiler: baseline }));
    assert.ok(expected.errors.length > 0);
    assert.equal(stageWork.options().brands, types);
    assert.equal(stageWork.options().observe, undefined);
    stageWork.bind(stageWork(() => {}));
    const session = new AutoMovieCompiler(stageWork.options());
    try {
      for (const run of [
        () => withStageCompiler(session, () => drawActs(input)),
        () => withStageCompiler.fresh(() => drawActs(input)),
        () => drawActs(input),
      ]) {
        const rows: stageWork.IRecord[] = [];
        const work = stageWork((row) => rows.push(row));
        stageWork.bind(work);
        const result = run();
        const before = work.totals();
        assert.ok(before["brand isMap"]! > 0);
        assert.deepEqual(read(result), expected);
        assert.deepEqual(work.totals(), { ...before, sample: 1 });
        assert.deepEqual(rows.at(-1)?.active, []);
      }
    } finally {
      session.close();
    }
  } finally {
    baseline.close();
    stageWork.bind(previous);
  }
});

test.each([8, 16])("both return checkpoints and caller callbacks survive %i nested plays", (count) => {
  const previous = stageWork.current();
  const rows: stageWork.IRecord[] = [];
  const active: string[] = [];
  const completed: string[] = [];
  stageWork.bind(stageWork((row) => rows.push(row), () => 0));
  try {
    const options = stageWork.options({ brands: types, observe({ name }, close) {
      active.push(name);
      close!(() => {
        assert.equal(active.pop(), name);
        completed.push(name);
      });
    } });
    assert.equal(options.brands, types);
    const enter = (name: string) => {
      let finish: (() => void) | undefined;
      options.observe!({ type: "execute", name, entry: "acts", revision: 1 }, (done) => { finish = done; });
      assert.ok(finish);
      return finish;
    };
    const parent = "stagingCompilation.played";
    const child = "stagingCompilation.playedContent";
    const brands = stageWork.options().brands!;
    for (let i = 0; i < count; ++i) {
      const outer = enter(parent);
      enter(child)();
      assert.equal(brands.isMap({}), false);
      outer();
    }
    const returns = rows.filter(({ phase }) => phase === "returned");
    assert.equal(returns.length, 2 * count);
    assert.deepEqual(active, []);
    assert.deepEqual(completed, Array.from({ length: count }, () => [child, parent]).flat());
    for (let i = 0; i < count; ++i) {
      assert.deepEqual(returns[2 * i]!.active, [parent]);
      assert.deepEqual(returns[2 * i + 1]!.active, []);
      assert.equal(returns[2 * i]!.counts["brand isMap"] ?? 0, i);
      assert.equal(returns[2 * i + 1]!.counts["brand isMap"], i + 1);
    }
  } finally {
    stageWork.bind(previous);
  }
});
