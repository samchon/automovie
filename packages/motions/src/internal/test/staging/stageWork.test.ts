import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { ORIGIN } from "../../statement/ORIGIN";
import { measured } from "../../statement/measured";
import { onPart } from "../../statement/onPart";
import { GROUND } from "./GROUND";
import { STAGE_START } from "./STAGE_START";
import { assertNear } from "./assertNear";
import { checkVaried } from "./checkVaried";
import { drawActs } from "./drawActs";
import { placeReacher } from "./placeReacher";
import { playActs } from "./playActs";
import { stageWork } from "./stageWork";
import { withStageCompiler } from "./withStageCompiler";

test("a variation records the seed or table row before each solve and marks each replay comparison", () => {
  const previous = stageWork.current();
  const rows: stageWork.IRecord[] = [];
  const work = stageWork((row) => {
    if (row.phase === "setup" || row.phase === "compare replay") rows.push(row);
  }, () => 0);
  stageWork.bind(work);
  try {
    checkVaried({
      seconds: 1.5, gravity: 0,
      body: (who) => placeReacher({ id: who, length: 0.5, at: checkVaried.placed(who, ORIGIN) }),
      numbers: { arrives: checkVaried.span(0.8, "begin", "arrival") },
      act: (who, { arrives }) => [AutoMovieMotionPosture.show({
        id: checkVaried.actOf(who), from: STAGE_START, arrives, lasts: null,
        bends: [{ coordinate: { body: who, of: "bend" }, value: -30 }],
      })],
      holds: (played, who) => assertNear(played.value(who, "bend", 1.2), -30, who, 0.5),
    });
    const setup = (request: number, seed?: number, value?: number) => ({
      request, phase: "setup",
      detail: {
        bodies: ["named", "beside"], seconds: 1.5, statements: value === undefined ? 3 : 5,
        manners: [
          { id: "mood", body: "named", seed, values: value === undefined ? undefined : [{ name: "skill", value }] },
          ...(value === undefined ? [] : [{ id: "beside mood", body: "beside", seed: undefined, values: [{ name: "skill", value: 1 - value }] }]),
        ],
      },
    });
    assert.deepEqual(rows.map(({ request, phase, detail }) => ({ request, phase, detail })), [
      setup(1, 7), setup(2, 7), { request: 2, phase: "compare replay", detail: { seed: 7 } },
      setup(3, 19), setup(4, 19), { request: 4, phase: "compare replay", detail: { seed: 19 } },
      setup(5, undefined, 0), setup(6, undefined, 1),
    ]);
  } finally {
    stageWork.bind(previous);
  }
});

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

test.each([8, 16])("keeps counts inside a stalled nested solve after %i calls", (count) => {
  let clock = 0;
  const rows: stageWork.IRecord[] = [];
  const work = stageWork((row) => rows.push(row), () => clock);
  const event = { type: "service", name: "stagingCompilation.solve", entry: "acts", revision: 1 } as const;
  for (let i = 0; i < count; ++i) work.observe(event);
  const before = rows.at(-1)!;
  const returns: (() => void)[] = [];
  work.observe(event, (close) => returns.push(close));
  assert.equal(rows.at(-1), before);
  clock += 1000;
  work.observe(event);
  assert.equal(rows.at(-1)!.counts["service stagingCompilation.solve"], count + 2);
  assert.deepEqual(rows.at(-1)!.active, [event.name]);
  returns.pop()!();
  assert.equal(before.counts["service stagingCompilation.solve"], count);
  assert.deepEqual(rows.at(-1)!.active, [event.name]);
  work.mark("assertions");
  assert.deepEqual(rows.at(-1)!.active, []);
});

test("Identify the last executed phase of each unfinished motion request", () => {
  const rows: stageWork.IRecord[] = [];
  const work = stageWork((row) => rows.push(row));
  const previous = stageWork.current();
  stageWork.bind(work);
  try {
    const played = withStageCompiler.fresh(() => playActs({ bodies: [GROUND], statements: [], seconds: 1 }));
    assert.equal(played.second("close"), 1);
    assert.equal(rows.at(-1)?.phase, "assertions");
    assert.ok(rows.some(({ phase }) => phase === "stagingCompilation.played"));
    assert.ok(!rows.some(({ phase }) => phase === "prepare reader"));
    const before = work.totals();
    for (let i = 0; i < 6; ++i) played.reader.read({ second: i / 6, side: "left", rates: true });
    assert.deepEqual(work.totals(), { ...before, sample: 6 });
    assert.equal(rows.filter(({ phase }) => phase === "prepare reader").length, 1);
    work.mark("setup");
    work.mark("compile");
    work.observe({ type: "service", name: "stagingCompilation.check", entry: "acts", revision: 1 });
    assert.equal(rows.at(-1)?.phase, "stagingCompilation.check");
    assert.equal(rows.at(-1)?.request, 2);
  } finally {
    stageWork.bind(previous);
  }
});

test.each([8, 16])("Compare changed motion failures by stable case diagnostic and side (%i reads)", (count) => {
  const rows: stageWork.IRecord[] = [];
  const work = stageWork((row) => rows.push(row));
  const previous = stageWork.current();
  stageWork.bind(work);
  try {
    const wish = measured("wish", STAGE_START, { type: "distance", from: onPart("ground", "top"), to: onPart("ground", "bottom") }, { least: 2 });
    const input = { bodies: [GROUND], seconds: 1, statements: [{ ...wish, required: true }] };
    const { played, errors } = drawActs(input);
    assert.ok(errors.length > 0);
    const result = rows.find(({ phase }) => phase === "compiled")!;
    assert.deepEqual((result.detail as { errors: unknown }).errors,
      errors.map(({ kind, path, reason }) => ({ kind, path, reason })));
    for (let i = 0; i < count; ++i)
      played.reader.read({ second: 0.5, side: i % 2 === 0 ? "left" : "right", rates: true });
    assert.equal(work.totals().sample, count);
    assert.deepEqual(rows.filter(({ phase }) => phase === "sample").slice(0, 2).map(({ detail }) => detail), [
      { n: 1, second: 0.5, side: "left", rates: true }, { n: 2, second: 0.5, side: "right", rates: true },
    ]);
    assert.throws(() => playActs(input, () => { throw new Error("interrupted trace"); }), /interrupted trace/);
    assert.equal(rows.at(-1)?.phase, "details");
    assert.equal(rows.at(-1)?.request, 2);
  } finally {
    stageWork.bind(previous);
  }
});
