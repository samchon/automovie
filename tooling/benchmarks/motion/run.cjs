const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const { Module, createRequire } = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { parseArgs } = require("node:util");

// Run from the repository root with PowerShell.
// pnpm --filter @automovie/test exec node (Join-Path $PWD 'tooling/benchmarks/motion/run.cjs') --workload humans --actors '1,10,50,100,300' --seed 307
// Use --workload staged-crowd --actors '100,300' --density dense --browser for the animated formation.
// The test workspace supplies esbuild. Sources retain their normal paths and
// the compiler keeps every output in memory.
const benchmarkRoot = path.resolve(__dirname, "../../..");
const root = path.resolve(process.env.AUTOMOVIE_BENCHMARK_SOURCE_ROOT ?? benchmarkRoot);
const fromRoot = createRequire(path.join(root, "package.json"));
const fromWebsite = createRequire(path.join(root, "website/package.json"));
const fromRunner = createRequire(path.resolve("package.json"));
const bones = [
  "hips", "head", "leftHand", "rightHand", "leftFoot", "rightFoot",
];
const origin = { x: 0, y: 0, z: 0 };
const fps = 60;

function loadSources() {
  const { transformSync } = fromRunner("esbuild");
  const compile = (content, file) => transformSync(content, {
    format: "cjs",
    loader: file.endsWith(".tsx") ? "tsx" : "ts",
    sourcefile: file,
    target: "node22",
  }).code;
  for (const extension of [".ts", ".tsx"]) {
    const native = require.extensions[extension];
    require.extensions[extension] = (module, file) => {
      const relative = path.relative(root, file);
      if (
        relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ||
        relative.split(path.sep).includes("node_modules")
      ) {
        assert(native, `No installed TypeScript loader for ${file}`);
        return native(module, file);
      }
      module._compile(compile(fs.readFileSync(file, "utf8"), file), file);
    };
  }
  // Both arms execute the head's benchmark fixture while relative and
  // workspace imports resolve from the selected revision.
  return (name) => {
    const filename = path.join(root, "tooling/benchmarks/motion", name);
    if (root === benchmarkRoot) return fromRoot(filename);
    const content = fs.readFileSync(path.join(__dirname, name), "utf8");
    const module = new Module(filename);
    module.filename = filename;
    module.paths = createRequire(filename).resolve.paths("three");
    module._compile(compile(content, filename), filename);
    return module.exports;
  };
}

function measure(run) {
  const before = performance.now();
  const cpu = process.cpuUsage();
  const value = run();
  const elapsed = performance.now() - before;
  const used = process.cpuUsage(cpu);
  return {
    value,
    timing: { wallMs: elapsed, cpuMs: (used.user + used.system) / 1000 },
  };
}

function print(stage, fields) {
  console.log(JSON.stringify({ stage, ...fields }));
}

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function evidenceJson(value) {
  return JSON.stringify(value, (_, item) => {
    if (item === undefined) return { $undefined: true };
    if (Object.is(item, -0)) return { $number: "-0" };
    if (typeof item === "number" && !Number.isFinite(item))
      return { $number: String(item) };
    return item;
  });
}

const testFixtures = {
  "selective-set-down": "motions/handling/test_motions_handling_selective_set_down",
  monkey: "motions/rope/test_motions_rope_monkey_traverse",
};

function loadTestFixture(workload) {
  const relative = testFixtures[workload];
  const file = ["integration", "test"].map((workspace) =>
    path.join(root, workspace, "src/features", relative + ".ts"),
  ).find((candidate) => fs.existsSync(candidate));
  assert.ok(file, `Expected the maintained ${relative} fixture`);
  return {
    inputHash: hash(fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n")),
    run: fromRoot(file)[path.basename(relative)],
  };
}

async function measureTestFixture(workload, { fixture, motions }) {
  const methods = ["pose", "bones", "prop", "site", "segments"];
  const prototype = motions.AutoMovieMotionHumanPerformance.prototype;
  const originals = methods.map((method) => prototype[method]);
  const values = new Map(methods.map((method) => [method, { count: 0, digest: createHash("sha256") }]));
  const note = (method, args, value) => {
    const evidence = values.get(method);
    ++evidence.count;
    evidence.digest.update(evidenceJson([args, value]) + "\n");
  };
  function observedSegments(segments) {
    return segments.map(({ entryTime, start, end, offset, motion, anchors }) => ({
      entryTime, start, end, offset, anchors,
      endOfMotion: motion.end, events: motion.events, contacts: motion.contacts,
    }));
  }
  for (const [index, method] of methods.entries()) {
    prototype[method] = function (...args) {
      const value = originals[index].apply(this, args);
      if (method === "segments") {
        note(method, args, observedSegments(value));
        return value;
      }
      return (...parameters) => {
        const result = value(...parameters);
        note(method, [args, parameters], result);
        return result;
      };
    };
  }
  const before = performance.now();
  const cpu = process.cpuUsage();
  let accepted = false;
  try {
    await fixture.run();
    accepted = true;
  } finally {
    const used = process.cpuUsage(cpu);
    const timing = { wallMs: performance.now() - before, cpuMs: (used.user + used.system) / 1000 };
    for (const [index, method] of methods.entries()) prototype[method] = originals[index];
    const observations = [...values].map(([method, { count, digest }]) => ({
      method, count, hash: digest.digest("hex"),
    }));
    print("result", {
      workload, inputHash: fixture.inputHash, accepted, fixture: timing,
      observations, outputHash: hash(evidenceJson(observations)),
      timingScope: "Maintained fixture, including body preparation, assertions, and observation hashing",
    });
  }
}

function frames(duration) {
  const times = [];
  for (let index = 0; index / fps < duration; ++index) times.push(index / fps);
  times.push(duration);
  return times;
}

function measureFrames(read, times) {
  for (const time of times.slice(0, 12)) read(time);
  const frameWall = new Float64Array(times.length);
  const heapUsedBeforeBytes = process.memoryUsage().heapUsed;
  const { timing } = measure(() => {
    for (let index = 0; index < times.length; ++index) {
      const before = performance.now();
      read(times[index]);
      frameWall[index] = performance.now() - before;
    }
  });
  const heapUsedAfterBytes = process.memoryUsage().heapUsed;
  frameWall.sort();
  const percentile = (fraction) =>
    frameWall[Math.ceil(frameWall.length * fraction) - 1];
  return {
    ...timing,
    frames: times.length,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    heapUsedBeforeBytes,
    heapUsedAfterBytes,
  };
}

function verifySeekOrder(read, duration, boundaries, seed, seededValue) {
  const times = [...new Set([
    0, duration / 4, duration / 2, 3 * duration / 4, duration,
    ...boundaries.filter((time) => time > 0 && time < duration),
  ])].sort((a, b) => a - b);
  const expected = times.map(read);
  const shuffled = times.map((time, index) => ({
    time, index, order: seededValue(seed, index),
  }));
  shuffled.sort((a, b) => a.order - b.order);
  for (const { time, index } of shuffled) assert.equal(read(time), expected[index]);
  for (let index = times.length - 1; index >= 0; --index) {
    assert.equal(read(times[index]), expected[index]);
    assert.equal(read(times[index]), expected[index]);
  }
  return hash(JSON.stringify(expected));
}

function heroInput(count, seed) {
  return {
    version: 1,
    seed: String(seed),
    mutuals: [],
    performers: Array.from({ length: count }, (_, index) => {
      const x = 1.5 * (index % 20);
      const z = 4 * Math.floor(index / 20);
      return {
        subject: `walker-${index}`,
        body: index % 2 === 0 ? "f1" : "m1",
        x, z, yaw: 0,
        proficiency: "trained",
        actions: [{ name: "walk", params: { to: { x, y: 0, z: z + 1.25 } } }],
      };
    }),
  };
}

function measureHuman(composition, workload, seed, engine, playground) {
  const count = composition.performers.length;
  const inputHash = hash(JSON.stringify(composition));
  print("start", { workload, count, inputHash });
  const bodies = new Set(composition.performers.map(({ body }) => body));
  const fixture = measure(() => {
    for (const body of bodies) playground.PlaygroundBodies.get(body);
  });
  const prepare = () => playground.PlaygroundPerformance.build(composition).performance;
  const cold = measure(() => prepare().end);
  const warm = measure(prepare);
  const performance = warm.value;
  assert.equal(performance.end, cold.value);
  const bind = measure(() => composition.performers.map(({ subject }) =>
    performance.preparePerformer(subject).prepareBones(bones),
  ));
  const times = frames(performance.end);
  const sample = measureFrames((time) => {
    for (const read of bind.value) read(time);
  }, times);
  const slots = bones.map((bone) => engine.AutoMovieEngineBoneIndex[bone]);
  const featured = workload === "contact" || workload === "office";
  const subjects = featured
    ? composition.performers
    : composition.performers.slice(0, 1);
  const boundaries = subjects.flatMap(({ subject }) =>
    performance.segments(subject).flatMap(({ entryTime, end, motion, offset }) => [
      entryTime,
      end,
      ...(featured ? motion.events.map(({ time }) => offset + time) : []),
    ]),
  );
  const verify = measure(() => verifySeekOrder((time) => hash(JSON.stringify(
    bind.value.map((read) => {
      const pose = read(time);
      return slots.map((slot) => {
        assert(pose[slot], `Expected requested bone ${slot} at ${time}`);
        return pose[slot];
      });
    }),
  )), performance.end, boundaries, seed, engine.AutoMovieEngineMath.seededValue));
  const contact = featured ? performance.frame({
    people: subjects.map(({ subject }) => ({ subject, pose: true, posture: true, contacts: true })),
    props: (composition.objects ?? []).map(({ subject }) => ({ subject, frame: true, state: true })),
  }) : undefined;
  const fidelityHash = contact?.success === true ? verifySeekOrder(
    (time) => hash(evidenceJson(contact.value(time))), performance.end, boundaries, seed,
    engine.AutoMovieEngineMath.seededValue,
  ) : undefined;
  print("result", {
    workload, count, inputHash, outputHash: verify.value, fidelityHash, fps, bones,
    duration: performance.end, fixture: fixture.timing, firstPrepare: cold.timing,
    repeatPrepare: warm.timing, bind: bind.timing, sample, verify: verify.timing,
    requestedActorReads: times.length * count,
  });
}

function measureFormation(count, seed, engine, render, archetypes, THREE) {
  const workload = "formations";
  const fixture = measure(() => archetypes.AutoMovieArchetypeBox.create({ id: "crowd-proxy" }, seed));
  const model = fixture.value;
  const files = Math.min(20, count);
  const design = {
    id: "crowd", model: model.id, count,
    layout: { kind: "line", files, ranks: Math.ceil(count / files), spacing: { lateral: 1, depth: 1 } },
    anchor: origin, facingDeg: 0, seed, capabilities: [], heroOverrides: [],
  };
  const before = { present: true, offset: origin, facingOffsetDeg: 0 };
  const slotMotions = [{
    id: "step-aside", formation: design.id, slots: [Math.floor(count / 2)],
    start: 0, end: 1, from: before,
    to: { ...before, offset: { x: 1, y: 0, z: 0 } }, easing: "linear",
  }];
  const inputHash = hash(JSON.stringify({ model, design, slotMotions }));
  print("start", { workload, count, inputHash });
  const compile = measure(() => engine.AutoMovieEnginePopulationRuntime.materializeCompiledFormation({
    formation: design, models: new Map([[model.id, model]]),
  }));
  const formation = compile.value;
  const build = measure(() => render.AutoMovieRenderFormation.buildInstancedFormation({
    formation, slotMotions, models: new Map(formation.lod.map(({ runtimeModel }) => [runtimeModel, model])),
  }));
  const runtime = build.value;
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200);
  camera.position.set(0, 30, 50);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const update = (time) => runtime.update(camera, 1080, time);
  const duration = 3;
  try {
    const meshes = runtime.object.children.filter((child) => child.isInstancedMesh);
    assert(meshes.length > 0, "Expected native instance batches");
    const sample = measureFrames(update, frames(duration));
    const verify = measure(() => verifySeekOrder((time) => {
      update(time);
      const { visible, culled, removed } = runtime.stats;
      assert.equal(visible.near + visible.far + culled + removed, count);
      const output = createHash("sha256");
      output.update(JSON.stringify(runtime.stats));
      for (const mesh of meshes) {
        const values = mesh.instanceMatrix.array;
        output.update(JSON.stringify([mesh.name, mesh.visible]));
        output.update(Buffer.from(values.buffer, values.byteOffset, values.byteLength));
      }
      return output.digest("hex");
    }, duration, [slotMotions[0].end], seed, engine.AutoMovieEngineMath.seededValue));
    const versions = () => meshes.reduce((sum, mesh) => sum + mesh.instanceMatrix.version, 0);
    update(2);
    const heldBefore = versions();
    update(2.25);
    const heldMatrixVersionChanges = versions() - heldBefore;
    print("result", {
      workload, count, inputHash, outputHash: verify.value, fps, duration, batches: meshes.length,
      model: "rigid proxy with one sparse slot cue",
      stages: "CPU updates, culling, and matrix writes",
      fixture: fixture.timing, compile: compile.timing, build: build.timing,
      sample, verify: verify.timing, heldMatrixVersionChanges,
    });
  } finally {
    runtime.dispose();
  }
}

function measureWardrobe(checkSceneTakes) {
  const { TakeCompute } = fromWebsite("./src/takes/package/TakeCompute.ts");
  const { BakedTake } = fromWebsite("./src/baked/BakedTake.ts");
  const { sceneChecks } = fromWebsite("./build/sceneChecks.ts");
  const { SCENE_FPS } = fromWebsite("./src/scenes/SCENE_FPS.ts");
  let accepted = true;
  for (const job of checkSceneTakes.list(["wardrobe-change"])) {
    const composition = measure(() => checkSceneTakes.compose(job));
    const inputHash = hash(JSON.stringify(composition.value));
    print("start", {
      workload: "wardrobe", job, inputHash, sceneSeed: composition.value.seed,
    });
    let observed = null;
    let built;
    const take = measure(() => TakeCompute.take(composition.value, SCENE_FPS, (performance, preparationMs, samplingMs, packingMs) => {
      built = performance;
      observed = { preparationMs, samplingMs, packingMs };
    }));
    const encoded = measure(() => "track" in take.value ? BakedTake.encode(take.value) : undefined);
    const verdict = measure(() => sceneChecks.judge(job, checkSceneTakes.admit(job, composition.value, take.value, built, encoded.value)));
    if (verdict.value !== null) accepted = false;
    print("result", {
      workload: "wardrobe", job, inputHash, fps: SCENE_FPS,
      compose: composition.timing, take: take.timing, observed, encode: encoded.timing,
      verify: verdict.timing, judgment: verdict.value,
      result: encoded.value === undefined ? take.value : { hash: hash(encoded.value), duration: take.value.duration, frames: take.value.track.frames },
    });
  }
  return accepted;
}

function measureStagedCrowd(specification, representation, source) {
  const { engine, stagedCrowd } = source;
  const inputHash = hash(JSON.stringify(specification));
  print("start", { workload: "staged-crowd", count: specification.count, representation, inputHash, groupMaterial: specification.groupMaterial });
  const fixture = measure(() => stagedCrowd.prepareStagedCrowdBodies(specification));
  const cold = measure(() => stagedCrowd.buildStagedCrowdPerformance(specification, representation, fixture.value));
  const { performance: staged, people, groupPeople, groups } = cold.value;
  const bind = measure(() => people.map(({ subject }) => staged.preparePerformer(subject).prepareBones(bones)));
  const contacts = staged.frame({ people: groupPeople.map(({ subject }) => ({ subject, contacts: true })) });
  assert.equal(contacts.success, true, JSON.stringify(contacts));
  const expectedWindows = groups.flatMap(({ contacts }) => contacts);
  assert.equal(contacts.value.contacts.length, 2 * expectedWindows.length);
  const edges = [...new Set(expectedWindows.flatMap(({ start, end }) => [start, end]))];
  let maxSiteGap = 0;
  for (const time of [...edges, ...expectedWindows.map(({ start, end }) => (start + end) / 2)]) {
    const active = contacts.value(time).people.flatMap(({ contacts }) => contacts?.active ?? []);
    const expected = expectedWindows.filter(({ start, end }) => start <= time && time < end);
    assert.equal(active.length, 2 * expected.length);
    for (const { effector, support } of active) {
      assert.equal(effector.geometry.type, "normal");
      assert.equal(support.geometry.type, "normal");
      const gap = engine.AutoMovieEngineVector3.distance(effector.geometry.point, support.geometry.point);
      assert.ok(gap <= engine.AutoMovieEngineFilmTolerance.SITE);
      assert.ok(engine.AutoMovieEngineVector3.dot(effector.geometry.normal, support.geometry.normal) < 0);
      maxSiteGap = Math.max(maxSiteGap, gap);
    }
  }
  const sample = measureFrames((time) => {
    for (const read of bind.value) read(time);
  }, frames(specification.duration));
  const cues = people.map(({ subject }) => [subject, staged.segments(subject).flatMap(
    ({ entryTime, end, offset, motion }) => [entryTime, end, ...motion.events.map(({ time }) => offset + time)],
  )]);
  // Sample all actors together at the featured actors' boundaries and the
  // formation phases. Hash every actor's own boundaries once to avoid an N² replay.
  const stageSubjects = new Set(specification.motion.performers.map(({ subject }) => subject));
  const bounds = cues.filter(([subject]) => stageSubjects.has(subject)).flatMap(([, seconds]) => seconds);
  const phases = specification.formations[0].motions.flatMap(({ start, end }) => [start, end]);
  const verify = measure(() => verifySeekOrder(
    (time) => hash(JSON.stringify({ bones: bind.value.map((read) => read(time)), contacts: contacts.value(time) })),
    specification.duration,
    [...bounds, ...edges, ...phases],
    specification.seed,
    engine.AutoMovieEngineMath.seededValue,
  ));
  print("result", {
    workload: "staged-crowd", representation, count: specification.count, duration: specification.duration,
    exactPeople: people.length, groupContactWindows: expectedWindows.length, inputHash, outputHash: verify.value,
    cueHash: hash(JSON.stringify(cues)),
    stageChoreography: "Published Dojo opening, two non-mutual martial-art performers",
    groupMaterial: specification.groupMaterial, groupSizes: groups.map(({ members }) => members.length),
    contactShapeCount: fixture.value.body.colliders.segments.reduce((sum, { shapes }) => sum + shapes.length, 0),
    maxSiteGap,
    fixture: fixture.timing, firstPrepare: cold.timing, bind: bind.timing, sample, verify: verify.timing,
  });
  if (representation === "instanced") {
    verifyStagedFormations(specification, source);
    const refusal = measure(() => stagedCrowd.verifyStagedCrowdRefusal(fixture.value, specification.duration));
    print("contact-refusal", {
      count: specification.count, groupMaterial: specification.groupMaterial,
      timing: refusal.timing, witness: refusal.value,
    });
  }
}

function verifyStagedFormations(specification, source) {
  const { stagedCrowd, THREE } = source;
  const built = measure(() => stagedCrowd.buildStagedFormations(specification));
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 150);
  camera.position.set(12, 49, 70);
  camera.lookAt(12, 0, 14);
  camera.updateMatrixWorld();
  const counts = specification.formations.map(({ design }) => design.count);
  try {
    const matrices = built.value.flatMap(({ object }) => object.children
      .filter((child) => child.isInstancedMesh)
      .map(({ instanceMatrix }) => instanceMatrix));
    const textures = built.value.flatMap((formation) => formation.describeTextureSources());
    assert.ok(textures.length > 0 && matrices.length > 0, "The background must draw animated instance tiers");
    const verified = measure(() => verifySeekOrder((time) => {
      const digest = createHash("sha256");
      for (const [index, runtime] of built.value.entries()) {
        runtime.update(camera, 1080, time);
        const { culled, removed, visible } = runtime.stats;
        assert.equal(culled + removed + visible.hero + visible.near + visible.far, counts[index]);
        digest.update(JSON.stringify(runtime.stats));
      }
      for (const { array } of matrices) digest.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
      return digest.digest("hex");
    }, specification.duration, [0, 4, 8], specification.seed, source.engine.AutoMovieEngineMath.seededValue));
    const versions = () => matrices.reduce((sum, matrix) => sum + matrix.version, 0);
    const samples = [];
    for (const [start, end] of [[1, 2], [5, 6], [9, 9.5]]) {
      for (const runtime of built.value) runtime.update(camera, 1080, start);
      const before = versions();
      for (const runtime of built.value) runtime.update(camera, 1080, end);
      samples.push({ start, end, dirtyGenerations: versions() - before });
    }
    print("formation-witness", {
      workload: "staged-crowd", count: specification.count, anonymous: counts.reduce((a, b) => a + b, 0),
      build: built.timing, verify: verified.timing, outputHash: verified.value,
      instanceBuffers: matrices.length, animatedTextureSources: textures.length, samples,
    });
  } finally {
    for (const runtime of built.value) runtime.dispose();
  }
}

async function playStagedCrowds(specifications, representations, density) {
  const { build } = fromRunner("esbuild");
  const { chromium } = fromWebsite("playwright-core");
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: ["tooling/benchmarks/motion/StagedCrowdBrowser.ts"],
    bundle: true,
    platform: "browser",
    target: "chrome120",
    write: false,
  });
  const browser = await chromium.launch({ channel: "chrome", headless: false });
  try {
    for (const { count, seed, duration, groupMaterial } of specifications) {
      for (const representation of representations) {
        for (const view of ["wide", "moving"]) {
          const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
          try {
            await page.setContent("<!doctype html><title>Staged crowd benchmark</title><canvas style='display:block;width:1920px;height:1080px'></canvas>");
            await page.addScriptTag({ content: bundle.outputFiles[0].text });
            const result = await page.evaluate(
              (options) => globalThis.playStagedCrowdBenchmark(options),
              { count, seed, density, groupMaterial, representation, view, frames: Math.round(duration * fps) + 1, warmup: 120 },
            );
            print("browser", { workload: "staged-crowd", count, seed, density, groupMaterial, representation, view, browser: browser.version(), ...result });
          } finally {
            await page.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    workload: { type: "string", default: "humans" },
    actors: { type: "string" },
    seed: { type: "string", default: "307" },
    density: { type: "string", default: "sparse" },
    "group-material": { type: "string", default: "canonical" },
    representation: { type: "string", default: "both" },
    browser: { type: "boolean", default: false },
  } });
  const { workload } = values;
  assert(["humans", "formations", "contact", "office", "wardrobe", "staged-crowd", ...Object.keys(testFixtures)].includes(workload), `Unknown workload ${workload}`);
  assert(["sparse", "dense"].includes(values.density), "Expected sparse or dense contact density");
  assert(["canonical", "markers"].includes(values["group-material"]), "Expected canonical or marker contact material");
  assert(["individual", "instanced", "both"].includes(values.representation), "Unknown crowd representation");
  assert(!values.browser || workload === "staged-crowd", "Browser measurement applies to the staged crowd");
  assert(!values.browser || root === benchmarkRoot, "The browser benchmark requires the fixture and browser bundle in the same checkout");
  const seed = Number(values.seed);
  assert(/^\d+$/.test(values.seed) && Number.isSafeInteger(seed) && seed <= 0xffffffff, "Expected an unsigned 32-bit seed");
  const populations = workload === "formations" || workload === "staged-crowd";
  const counts = (values.actors ?? (populations ? "100,300" : "1,10,50,100,300")).split(",").map((count) => {
    const value = Number(count);
    assert(/^[1-9]\d*$/.test(count) && Number.isSafeInteger(value), `Invalid actor count ${count}`);
    return value;
  });
  assert(values.actors === undefined || workload === "humans" || populations, "Actor counts apply to humans and formations");
  const load = measure(() => {
    const benchmark = loadSources();
    const engine = fromRoot("./packages/engine/src/index.ts");
    if (workload === "staged-crowd") return {
      engine, stagedCrowd: benchmark("StagedCrowdScenario.ts"), THREE: fromWebsite("three"),
    };
    if (workload === "formations") return {
      engine, render: fromRoot("./packages/render/src/index.ts"),
      archetypes: fromRoot("./packages/archetypes/src/index.ts"), THREE: fromWebsite("three"),
    };
    if (Object.hasOwn(testFixtures, workload)) return {
      fixture: loadTestFixture(workload), motions: fromRoot("./packages/motions/src/index.ts"),
    };
    return {
      engine,
      PlaygroundBodies: fromWebsite("./src/playground/package/PlaygroundBodies.ts").PlaygroundBodies,
      PlaygroundPerformance: fromWebsite("./src/playground/package/PlaygroundPerformance.ts").PlaygroundPerformance,
      checkSceneTakes: workload === "humans" ? undefined : fromWebsite("./build/checkSceneTakes.ts").checkSceneTakes,
    };
  });
  const source = load.value;
  print("module-load", {
    workload, seed, node: process.version, v8: process.versions.v8,
    esbuild: fromRunner("esbuild").version, cpu: os.cpus()[0]?.model, ...load.timing,
  });
  if (workload === "staged-crowd") {
    const specifications = counts.map((count) => source.stagedCrowd.specifyStagedCrowd(count, seed, values.density, values["group-material"]));
    const representations = values.representation === "both" ? ["individual", "instanced"] : [values.representation];
    for (const spec of specifications)
      for (const representation of representations) measureStagedCrowd(spec, representation, source);
    if (values.browser) await playStagedCrowds(specifications, representations, values.density);
  } else if (workload === "formations") {
    for (const count of counts) measureFormation(count, seed, source.engine, source.render, source.archetypes, source.THREE);
  } else if (workload === "wardrobe") {
    if (!measureWardrobe(source.checkSceneTakes)) process.exitCode = 1;
  } else if (Object.hasOwn(testFixtures, workload)) {
    await measureTestFixture(workload, source);
  } else if (workload === "office") {
    const job = source.checkSceneTakes.list(["office"])[0];
    measureHuman(source.checkSceneTakes.compose(job), workload, seed, source.engine, source);
  } else if (workload === "contact") {
    // The published take exercises the shared clasp while one actor supports
    // the other's transition between two seats.
    const job = source.checkSceneTakes.list(["supported-chair-to-bed"])[0];
    measureHuman(source.checkSceneTakes.compose(job), workload, seed, source.engine, source);
  } else {
    for (const count of counts) measureHuman(heroInput(count, seed), workload, seed, source.engine, source);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
