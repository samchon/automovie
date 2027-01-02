import {
  AutoMovieArchetypeDrinkware, AutoMovieArchetypePart, AutoMovieArchetypeShoppingTrolley,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieErrorBase, IAutoMovieStagingAnswer, IAutoMovieStagingCondition } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buffer } from "node:stream/consumers";
import { test, vi } from "vitest";

import { compressedBake } from "../../../scripts/bake";
import { exportMotion } from "../../../scripts/exportMotion";
import { bakedFile } from "../../stage/bakedFile";
import { RECIPES } from "../catalog/RECIPES";
import { FLOOR, START, frame, mark, place } from "../catalog/stage";
import type { IPreparedMotion } from "./IPreparedMotion";
import { collectMotion } from "./collectMotion";
import { describeMotion } from "./describeMotion";
import { motionChecks } from "./motionChecks";
import { prepareMotion } from "./prepareMotion";

const warning: IAutoMovieErrorBase = {
  domain: "compiler", kind: "parameter", path: "step", severity: "warning",
  value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
};
const partial = { ...warning, path: "bounds", severity: "error" as const };
const missing = { ...partial, path: "model" };

function mug(id: string, height: number) {
  return AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(
    AutoMovieArchetypeDrinkware.part({
      kind: "mug", height, diameter: 0.08, wall: 0.004, kg: 0.31,
      handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012,
    }),
  ));
}

test("Retain pour carry and fingertip witnesses through changes in support and grip", async () => {
  const model = mug("vessel", 0.17);
  const end = mark("start", 0.2);
  const when = { type: "interval", from: START, to: end } as const;
  // The grip is half way up the mug, one radius, opening and half bar diameter from its axis.
  const fingertip = { type: "offset", from: FLOOR, by: place(0.076, 0.935, 0).place } as const;
  for (const [inverted, shift, misses] of [
    [false, 0, []], [false, 0.13567, ["grip"]], [true, 0, ["lip", "grip"]],
  ] as const) {
    const start = place(shift, 0.85, 0);
    const rotation = inverted ? { x: 1, y: 0, z: 0, w: 0 } : start.place.rotation;
    const result = prepareMotion("carry", {
      actors: [], end,
      camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
      props: [{ model, fixed: true, start: { ...start, place: { ...start.place, rotation } } }],
      statements: [
        { type: "condition", id: "lip", required: true, when, that: {
          type: "within", within: { least: 0.85 },
          measure: { type: "distance", from: FLOOR, to: frame("vessel", "lip"), along: { x: 0, y: 1, z: 0 } },
        } },
        { type: "condition", id: "grip", required: true, when, that: {
          type: "within", within: { most: 0.001 },
          measure: { type: "distance", from: fingertip, to: frame("vessel", "grip") },
        } },
      ],
    });
    assert.ok(result.value, JSON.stringify(result.findings));
    const bytes = await buffer(compressedBake(result.value));
    const saved = await bakedFile.read<IPreparedMotion>(new Blob([new Uint8Array(bytes)]));
    assert.deepEqual(result.checkCounts, { passed: 2 - misses.length, failed: misses.length, unverified: 0 });
    assert.deepEqual(Object.keys(saved).sort(), ["camera", "checks", "drawings", "findings", "motion"]);
    assert.deepEqual(saved.checks, result.value.checks);
    const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
    assert.deepEqual(saved.checks.map((line) => line.split(",")[0]!).sort(compare), [...misses].sort(compare));
    const report = describeMotion(saved.findings, saved.checks);
    for (const check of saved.checks) {
      assert.match(check, /0–0\.2 s.*short by .* m/);
      assert.ok(report.text.includes(check));
    }
    if (shift) {
      const amount = /grip, .*short by ([\d.]+) m/.exec(report.text);
      assert.ok(amount && Math.abs(Number(amount[1]) - 0.13467) < 1e-8, report.text);
    }
  }
});

test("Pour and return preserve the reverse miss, timed grip and continuous placement", async () => {
  for (const [height, support, half, shift] of [
    [0.17, 0.85, 0.4, 0.13567], [0.17, 0.75, 0.4, 0], [0.09, 0.85, 0.8, 0.421319],
  ] as const) {
    const middle = mark("start", half);
    const end = mark("start", 2 * half);
    const start = place(0, 0.965, 0);
    const tipped = { position: { x: shift, y: 0.965, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
    const phases = [START, middle, end];
    // The receiver rim stands at support. A half turn about Z puts the pouring lip one vessel height below its base.
    const conditions = ["pour", "return"].map((id, i): IAutoMovieStagingCondition => ({
      type: "condition", id, required: true, when: { type: "interval", from: phases[i]!, to: phases[i + 1]! },
      that: { type: "within", within: { least: 0 }, measure: {
        type: "distance", from: frame("receiver", "lip"), to: frame("vessel", "lip"), along: { x: 0, y: 1, z: 0 },
      } },
    }));
    const result = prepareMotion("tip", {
      actors: [], end, camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
      props: [
        { model: mug("vessel", height), start },
        { model: mug("receiver", 0.1), start: place(shift, support - 0.1, 0), fixed: true },
      ],
      statements: [
        { type: "base", id: "tipOver", body: "vessel", keys: [], during: { type: "interval", from: START, to: end },
          root: { in: FLOOR, keys: [
            { at: START, place: start.place }, { at: middle, place: tipped }, { at: end, place: start.place },
          ] }, pace: { type: "eased" } },
        ...conditions,
        { type: "condition", id: "finger", required: true, when: { type: "moment", at: middle },
          that: { type: "within", within: { most: 0.001 }, measure: {
            type: "distance", from: frame("vessel", "grip"),
            to: { type: "offset", from: FLOOR, by: place(-0.076, 0.965 - height / 2, 0).place },
          } } },
      ],
    });
    assert.ok(result.value, JSON.stringify(result.findings));
    const bytes = await buffer(compressedBake(result.value));
    const saved = await bakedFile.read<IPreparedMotion>(new Blob([new Uint8Array(bytes)]));
    const expected = height === 0.17 && support === 0.85 ? ["pour", "return", "finger"] : shift ? ["finger"] : [];
    const conditionsOnly = saved.checks.filter((line) => /^(pour|return|finger),/.test(line));
    assert.deepEqual(conditionsOnly.map((line) => line.split(",")[0]), expected, saved.checks.join("\n"));
    assert.deepEqual(saved.checks, result.value.checks);
    for (const check of conditionsOnly) {
      const miss = /short by ([\d.]+) m/.exec(check);
      const distance = check.startsWith("finger") ? shift - 0.001 : 0.055;
      assert.ok(miss && Math.abs(Number(miss[1]) - distance) < 1e-8, check);
    }
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: saved.motion }).value;
    const position = (second: number, side: "left" | "right") => {
      const body = reader.read({ second, side }).bodies[1]!;
      assert.ok(body.type === "present");
      return body.frames[0]!;
    };
    for (const side of ["left", "right"] as const)
      assert.ok(Math.abs(position(half, side) - shift) < 1e-8);
    for (const t of [0, 0.25, 0.5, 0.75])
      assert.ok(Math.abs(position(t * half, "right") - position((2 - t) * half, "left")) < 1e-8);
  }
});

test("A coated trolley keeps animation rigs mass-free while standalone model compilation retains supplied mass", () => {
  const { REFERENCE } = AutoMovieArchetypeShoppingTrolley;
  const model = AutoMovieArchetypePart.model(
    "cart",
    AutoMovieArchetypePart.use(AutoMovieArchetypeShoppingTrolley.part({ ...REFERENCE }), {
      seed: 1,
      coats: { ".": { roughness: 0.55 } },
    }),
  );
  const result = prepareMotion("parked", {
    actors: [], props: [{ model, fixed: true, start: place(0, 0, 0) }], statements: [], end: mark("start", 0.1),
    camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
  });
  assert.ok(result.value, JSON.stringify(result.findings));
  const { links } = result.value.motion.bodies[1]!.rig.rig;
  // Pure geometric rig projection for animation leaves mass uncomputed (null) rather than fabricating 0 kg.
  assert.deepEqual(links.filter(({ mass }) => mass !== null).map(({ id }) => id), []);
  // Standalone model compilation still retains the supplied physical mass.
  const compiler = new AutoMovieCompiler();
  try {
    const compiled = compiler.model.compile(model);
    assert.ok(compiled.value !== null, JSON.stringify(compiled.success ? [] : compiled.errors));
    const scene = compiler.model.product(compiled.value, { type: "scene" });
    assert.ok(scene.value !== null, JSON.stringify(scene.success ? [] : scene.errors));
    assert.ok(scene.value.body !== null);
    assert.ok(Math.abs(scene.value.body.mass - REFERENCE.mass) < 1e-9);
  } finally {
    compiler.close();
  }
});

test("count judged answers independently of wishes, unread paths and ordered witnesses", () => {
  const base = { part: "grip", interval: { start: 0, end: 1 }, worst: null };
  const met: IAutoMovieStagingAnswer = {
    ...base, outcome: { type: "met", by: "samples", remains: { value: 0, unit: "m" } },
  };
  const missed: IAutoMovieStagingAnswer = {
    ...base, outcome: { type: "impossible", remains: { value: 1, unit: "m" }, against: [], reason: "too far" },
  };
  const missing: IAutoMovieStagingAnswer = { ...base, outcome: { type: "untested", missing: "mass" } };
  const hidden: IAutoMovieStagingAnswer = {
    ...met, hidden: [{ type: "undecided", reason: "first" }, { type: "undecided", reason: "second" }],
  };
  function read(answers: IAutoMovieStagingAnswer[], unread: string[] = [], wish = false) {
    const counts = { passed: 0, failed: 0, unverified: 0 };
    const checks = motionChecks({
      statements: [{
        statement: { path: ["lift"], passes: [2] }, answers, unread, assumed: [], removed: null,
        ...(wish ? { wish: true as const } : {}),
      }], pairs: [], limits: [],
    }, counts);
    return [counts.passed, counts.failed, counts.unverified, checks];
  }
  const address = "lift [passes 2], grip, 0–1 s: ";
  const failure = address + "impossible, short by 1 m, too far";
  const absent = address + "untested, missing mass";
  const witnesses = [address + "undecided, first", address + "undecided, second"];
  const unread = "lift [passes 2]: unread hand";
  const empty = { passed: 0, failed: 0, unverified: 0 };
  assert.deepEqual(motionChecks({ statements: [], limits: [], pairs: [] }, empty), []);
  assert.deepEqual(empty, { passed: 0, failed: 0, unverified: 0 });
  assert.deepEqual(read([met, missed], [], true), [0, 0, 0, []]);
  assert.deepEqual(read([{ ...missed, wish: true }]), [0, 0, 0, []]);
  assert.deepEqual(read([], ["hand"]), [0, 0, 0, [unread]]);
  assert.deepEqual(read([met, met]), [2, 0, 0, []]);
  assert.deepEqual(read([missed]), [0, 1, 0, [failure]]);
  assert.deepEqual(read([missing]), [0, 0, 1, [absent]]);
  assert.deepEqual(read([hidden]), [1, 0, 0, witnesses]);
  assert.deepEqual(read([met, missing, hidden, missed], ["hand"]), [2, 1, 1, [absent, ...witnesses, failure, unread]]);
});

test("only the injected clock origin loses export credit, with all witnesses retained", () => {
  const base = { part: null, interval: { start: 0, end: 0 }, worst: 0 };
  const met: IAutoMovieStagingAnswer = {
    ...base, outcome: { type: "met", by: "proof", remains: { value: 0, unit: "s" } },
  };
  let reads = 0;
  const origin = {
    statement: { get path() { ++reads; return ["start"]; }, passes: [] }, answers: [met], unread: [], assumed: [], removed: null,
  };
  const report = { statements: [origin], pairs: [], limits: [] };
  const raw = { passed: 0, failed: 0, unverified: 0 };
  assert.deepEqual(motionChecks(report, raw), []);
  assert.deepEqual(raw, { passed: 1, failed: 0, unverified: 0 });
  assert.equal(reads, 0);
  assert.deepEqual(motionChecks(report, undefined, START.id), []);
  assert.equal(reads, 0);
  const counts = { passed: 0, failed: 0, unverified: 0 };
  const checks = motionChecks({
    ...report,
    statements: [
      { ...origin, answers: [
        { ...met, hidden: [{ type: "undecided", reason: "clock bound" }] },
        { ...base, outcome: { type: "nearest", remains: { value: 1, unit: "s" }, against: [] } },
        { ...base, outcome: { type: "untested", missing: "clock" } },
      ], unread: ["offset"] },
      { ...origin, statement: { path: ["act", "start"], passes: [] } },
      { ...origin, statement: { path: ["start"], passes: [0] } },
      { ...origin, statement: { path: ["cue"], passes: [] } },
    ],
  }, counts, START.id);
  assert.deepEqual(counts, { passed: 3, failed: 1, unverified: 1 });
  // The hidden clock witness shares its address with the check for export credit.
  // Each of the three answers and the unread field needs at most one lookup.
  assert.ok(reads <= 4, `clock address read ${reads} times`);
  assert.deepEqual(checks, [
    "start, 0–0 s, worst at 0 s: undecided, clock bound",
    "start, 0–0 s, worst at 0 s: nearest, short by 1 s",
    "start, 0–0 s, worst at 0 s: untested, missing clock",
    "start: unread offset",
  ]);
});

test("the host bow keeps both soles planted across the approach and low hold without physics", async () => {
  const recipe = await RECIPES.bow();
  const bow = recipe.statements.find(({ id }) => id === "bow");
  assert.ok(bow?.type === "group");
  const phasePose = bow.phasePose;
  assert.ok(phasePose !== undefined, "bow lowers to a pure animator phasePose");
  assert.equal(phasePose.body, "host");
  assert.equal(phasePose.repeat.count, 1);
  const beat = phasePose.repeat.cycle[0]!;
  assert.deepEqual(beat.keys.map(({ name }) => name), ["still", "low", "left", "risen"]);
  for (const key of beat.keys) {
    const planted = key.targets?.filter(({ mode }) => mode === "plant").map(({ site }) => site) ?? [];
    assert.deepEqual(planted, ["leftSole", "rightSole"], `bow/${key.name} plants both soles`);
  }
  for (const name of ["low", "left"] as const) {
    const key = beat.keys.find((entry) => entry.name === name)!;
    const spine = key.channels?.find(({ of, axis }) => of === "spine" && axis === "flexion")?.value;
    const chest = key.channels?.find(({ of, axis }) => of === "chest" && axis === "flexion")?.value;
    assert.equal(Number(spine) + Number(chest), 35, `bow/${name} leans 35 degrees`);
  }
  const serialized: string = JSON.stringify(bow);
  assert.equal(serialized.includes('"type":"support"'), false);
  assert.equal(serialized.includes('"type":"mass"'), false);
});

test("the motion export gates on evidence, prints witnesses in order and bakes only the browser value", async () => {
  const id = "bow";
  const { camera } = await RECIPES[id]();
  const prepared = prepareMotion(id, { actors: [], statements: [], camera, end: mark("start", 3.95) });
  assert.ok(prepared.value, JSON.stringify(prepared.findings));
  assert.equal(prepared.errors, 0);
  assert.deepEqual(prepared.checkCounts, { passed: 0, failed: 0, unverified: 0 });
  await assert.rejects(exportMotion(id, prepared), { message: "bow has no motion checks" });
  await assert.rejects(exportMotion(id, { ...prepared, value: null }), { message: "bow does not play" });
  await assert.rejects(exportMotion(id, { ...prepared, errors: 1 }), { message: "bow has 1 error findings" });
  for (const end of [1.8, 1.8 - Number.EPSILON]) {
    const { motion } = prepared.value;
    await assert.rejects(exportMotion(id, {
      ...prepared,
      value: { ...prepared.value, motion: { ...motion, interval: { ...motion.interval, end } } },
    }), { message: `bow still 1.8 s lies outside its ${end} s motion` });
  }

  const base = { part: "grip", interval: { start: 0, end: 1 }, worst: null };
  const met: IAutoMovieStagingAnswer = {
    ...base, outcome: { type: "met", by: "samples", remains: { value: 0, unit: "m" } },
  };
  const failed: IAutoMovieStagingAnswer = {
    ...base, outcome: { type: "impossible", remains: { value: 1, unit: "m" }, against: [], reason: "too far" },
  };
  const missing: IAutoMovieStagingAnswer = { ...base, outcome: { type: "untested", missing: "mass" } };
  const hidden: IAutoMovieStagingAnswer = {
    ...met, hidden: [{ type: "undecided", reason: "first" }, { type: "undecided", reason: "second" }],
  };
  const prefix = "  bow: lift, grip, 0–1 s: ";
  const witnesses = [prefix + "undecided, first", prefix + "undecided, second"];
  const absent = prefix + "untested, missing mass";
  const miss = prefix + "impossible, short by 1 m, too far";
  const empty = "bow has no motion checks";
  const refusal = "bow has 1 failed motion checks";
  for (const [answers, unread, lines, failure, summary] of [
    [[], [], [], empty, null],
    [[{ ...met, wish: true }], [], [], empty, null],
    [[], ["hand"], ["  bow: lift: unread hand"], empty, null],
    [[met, met], [], [], null, "2 checks passed, 0 unverified"],
    [[failed], [], [miss], refusal, null],
    [[missing], [], [absent], null, "0 checks passed, 1 unverified"],
    [[hidden], [], witnesses, null, "1 checks passed, 0 unverified"],
    [[met, missing], ["hand"], [absent, "  bow: lift: unread hand"], null, "1 checks passed, 1 unverified"],
    [[hidden, missing, failed], [], [...witnesses, absent, miss], refusal, null],
  ] as const) {
    const checkCounts = { passed: 0, failed: 0, unverified: 0 };
    const checks = motionChecks({
      statements: [{
        statement: { path: ["lift"], passes: [] }, answers, unread, assumed: [], removed: null,
      }], pairs: [], limits: [],
    }, checkCounts);
    const input: ReturnType<typeof prepareMotion> = { ...prepared, value: { ...prepared.value, checks }, checkCounts };
    const errors: string[] = [];
    const logs: string[] = [];
    const directory = mkdtempSync(join(tmpdir(), "automovie-export-"));
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(directory);
    const log = vi.spyOn(console, "log").mockImplementation((line: string) => { logs.push(line); });
    const error = vi.spyOn(console, "error").mockImplementation((line: string) => { errors.push(line); });
    try {
      const output = join(directory, "public", bakedFile.path("motions", id));
      if (failure) {
        await assert.rejects(exportMotion(id, input), { message: failure });
        assert.equal(existsSync(output), false);
        assert.deepEqual(logs, []);
      } else {
        await exportMotion(id, input);
        assert.equal(logs.length, 1);
        assert.ok(summary);
        assert.ok(logs[0]!.includes(summary));
        const saved = await bakedFile.read<IPreparedMotion>(new Blob([new Uint8Array(readFileSync(output))]));
        assert.deepEqual(Object.keys(saved).sort(), ["camera", "checks", "drawings", "findings", "motion"]);
        assert.deepEqual(saved.checks, checks);
        assert.deepEqual(saved.camera, camera);
        assert.equal(saved.motion.interval.end, 3.95);
      }
      assert.deepEqual(errors, lines);
    } finally {
      log.mockRestore();
      error.mockRestore();
      cwd.mockRestore();
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("the motion CLI validates the selection before baking and reports a failed bow export once", () => {
  const directory = mkdtempSync(join(tmpdir(), "automovie-motion-cli-"));
  const summary = join(directory, "summary.md");
  try {
    // A file in place of the public directory makes the real bake fail.
    writeFileSync(join(directory, "public"), "");
    const run = (...ids: string[]) => spawnSync(process.execPath, [
      "scripts/source.ts", "src/showcase/runtime/fixtures/motionCli.ts", ...ids,
    ], {
      cwd: join(__dirname, "../../.."),
      encoding: "utf8",
      env: { ...process.env, MOTION_TEST_DIRECTORY: directory,
        WEBSITE_FAILURE_DETAILS: "1", GITHUB_STEP_SUMMARY: summary },
    });
    const invalid = run("bow", "not-a-card");
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.match(invalid.stderr, /No example is called not-a-card/u);
    assert.equal(existsSync(summary), false);
    const failed = run("bow");
    assert.equal(failed.status, 1, failed.stderr);
    assert.match(failed.stderr, /ENOTDIR|EEXIST/u);
    assert.equal(readFileSync(summary, "utf8"), "- Motion export failed for bow\n");
    assert.equal(existsSync(join(directory, "public", bakedFile.path("motions", "bow"))), false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Retain opposing limits, pass identity and a hidden crossing beside a measured result", () => {
  const interval = { start: 0, end: 1 };
  const remains = { value: 0.055, unit: "m" } as const;
  const meeting = { path: ["lift", "grip"], passes: [3] };
  const checks = motionChecks({
    statements: [], limits: [],
    pairs: [
      { a: "vessel", b: "table", meeting, least: { value: -0.055, unit: "m" }, answer: {
        interval, part: "lip", worst: 0.4, outcome: {
          type: "impossible", remains, reason: "below support", against: [
            { type: "statement", statement: meeting },
            { type: "limit", body: "arm", part: "elbow", field: "reach", limit: { value: 0.4, unit: "m" } },
          ],
        },
      } },
      { a: "finger", b: "string", meeting: null, least: null, answer: {
        interval, part: null, worst: null, outcome: { type: "met", by: "samples", remains: { value: 0, unit: "m" } },
        hidden: [{ type: "undecided", reason: "unresolved crossing" }],
      } },
    ],
  });
  const report = describeMotion([], checks);
  assert.match(report.text, /lift\/grip \[passes 3\] \(least -0\.055 m\).*worst at 0\.4 s/);
  assert.match(report.text, /against lift\/grip \[passes 3\], arm\.elbow\.reach \(0\.4 m\), below support/);
  assert.match(report.text, /finger and string, .*undecided, unresolved crossing/);
});

test("Read only demanded load addresses and keep distinct contacts at repeated times", () => {
  for (const size of [1, 2]) {
    let addresses = 0;
    const seconds = [[0.7, 5], [1.812, 4], [4.192, 5]] as const;
    const statements = seconds.flatMap(([second, n]) => Array.from({ length: size * n }, (_, i) => {
      const load: IAutoMovieStagingAnswer = {
        part: "normal", interval: { start: second, end: second }, worst: null,
        outcome: { type: "untested", missing: "mass of root of cart" },
      };
      return {
        statement: { get path() { ++addresses; return ["cart", "contact" + i]; }, passes: [] },
        answers: [load], unread: [], assumed: [], removed: null,
      };
    }));
    const wishes = statements.map((entry) => ({ ...entry, wish: true as const }));
    assert.deepEqual(motionChecks({ statements: wishes, limits: [], pairs: [] }), []);
    assert.equal(addresses, 0);
    const measured = motionChecks({ statements, limits: [], pairs: [] });
    assert.equal(addresses, 14 * size);
    assert.equal(new Set(measured).size, 14 * size);
    for (const [second, n] of seconds)
      assert.equal(measured.filter((line) => line.includes(`${second}–${second} s`)).length, n * size);
    assert.ok(measured.every((line) => line.endsWith("untested, missing mass of root of cart")));
  }
});

test("Keep an untested load with its pass, without counting wishes or inventing a force", () => {
  const load: IAutoMovieStagingAnswer = {
    part: "normal", interval: { start: 0, end: 0.88 }, worst: null,
    outcome: { type: "untested", missing: "cart.root.mass" },
  };
  const checks = motionChecks({
    statements: [{
      statement: { path: ["carry", "support"], passes: [2] }, answers: [load, { ...load, wish: true }],
      unread: [], assumed: [], removed: null,
    }],
    pairs: [], limits: [],
  });
  assert.deepEqual(describeMotion([], checks), {
    summary: "Unresolved motion checks",
    text: "carry/support [passes 2], normal, 0–0.88 s: untested, missing cart.root.mass",
  });
});

test("A missing gesture prerequisite identifies the unresolved moment before playback", () => {
  const result = prepareMotion("greeting", {
    actors: [], statements: [], end: mark("greet/leaves0", 0.2),
    camera: { eye: { x: 0, y: 1, z: 3 }, target: { x: 0, y: 1, z: 0 } },
  });
  assert.ok(result.errors > 0);
  assert.match(describeMotion(result.findings).text, /greet\/leaves0/);
});

test("Retain pour, carry and fingertip witnesses through changes in support and grip", async () => {
  const support = {
    ...partial, path: "table", reason: "base below support", value: 0.795, expected: "at least 0.85 m",
    location: { subject: "vessel", point: { x: 0, y: 0.795, z: 1 }, filmTime: 2.05 },
  };
  const load = {
    ...missing, path: "cart.root", reason: "unknown mass", value: null,
    location: { subject: "cart", filmTime: 0 },
  };
  const grip = {
    ...partial, path: "rightPalm", reason: "lost grip", value: 0.13567, expected: "within 0.001 m",
    location: { subject: "string", filmTime: 0.88 },
  };
  const result = collectMotion((take) => {
    take({ success: false, value: null, errors: [support, load] });
    return take({ success: false, value: "partial", errors: [grip] });
  });
  const bytes = await buffer(compressedBake(result));
  const saved = await bakedFile.read<typeof result>(new Blob([new Uint8Array(bytes)]));
  const report = describeMotion(saved.findings);
  assert.deepEqual(saved.findings, [support, load, grip]);
  assert.equal(report.summary, "3 errors");
  const lines = report.text.split("\n");
  assert.match(lines[0]!, /vessel, 2\.05 s, \(0, 0\.795, 1\) m, 0\.795 .*at least 0\.85 m/);
  assert.match(lines[1]!, /cart\.root \[cart, 0 s\]: unknown mass/);
  assert.match(lines[2]!, /rightPalm .*string, 0\.88 s, 0\.13567 .*within 0\.001 m/);
});

test("motion compilation reports every stage even when the final drawing is unavailable", () => {
  const result = collectMotion((take) => {
    const first = take({ success: true, value: 3, warnings: [warning] });
    const next = take({ success: false, value: 2, warnings: [warning], errors: [partial] });
    const drawing = take({ success: false, value: null, warnings: [warning], errors: [missing] });
    return [first, next, drawing];
  });
  assert.deepEqual(result, {
    value: [3, 2, null], findings: [warning, warning, partial, warning, missing], errors: 2, warnings: 3,
  });
});

test("motion findings survive a baked partial result, a failed drawing and a clean replay", async () => {
  const asset = collectMotion((take) =>
    take({ success: false, value: "step", warnings: [warning], errors: [partial] }));
  const bytes = await buffer(compressedBake(asset));
  const saved = await bakedFile.read<typeof asset>(new Blob([new Uint8Array(bytes)]));
  const failed = collectMotion((take) => take({ success: false, value: null, errors: [missing] }), saved.findings);
  assert.deepEqual(failed, { value: null, findings: [warning, partial, missing], errors: 2, warnings: 1 });
  assert.deepEqual(collectMotion(() => saved.value, saved.findings), asset);
  assert.deepEqual(collectMotion(() => "next"), { value: "next", findings: [], errors: 0, warnings: 0 });
});
