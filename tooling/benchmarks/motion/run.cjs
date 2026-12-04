const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { parseArgs } = require("node:util");

// Run from the repository root with PowerShell.
// pnpm --filter @automovie/test exec node (Join-Path $PWD 'tooling/benchmarks/motion/run.cjs') --workload humans --actors '1,10,50,100,300' --seed 307
// The test workspace supplies esbuild. Sources retain their normal paths and
// the compiler keeps every output in memory.
const root = path.resolve(__dirname, "../../..");
const fromRoot = createRequire(path.join(root, "package.json"));
const fromWebsite = createRequire(path.join(root, "website/package.json"));
const bones = [
  "hips", "head", "leftHand", "rightHand", "leftFoot", "rightFoot",
];
const origin = { x: 0, y: 0, z: 0 };
const fps = 60;

function loadSources() {
  const fromRunner = createRequire(path.resolve("package.json"));
  const { transformSync } = fromRunner("esbuild");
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
      const output = transformSync(fs.readFileSync(file, "utf8"), {
        format: "cjs",
        loader: extension === ".tsx" ? "tsx" : "ts",
        sourcefile: file,
        target: "node22",
      });
      module._compile(output.code, file);
    };
  }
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
  const subjects = workload === "contact"
    ? composition.performers
    : composition.performers.slice(0, 1);
  const boundaries = subjects.flatMap(({ subject }) =>
    performance.segments(subject).flatMap(({ entryTime, end, motion, offset }) => [
      entryTime,
      end,
      ...(workload === "contact" ? motion.events.map(({ time }) => offset + time) : []),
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
  print("result", {
    workload, count, inputHash, outputHash: verify.value, fps, bones,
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

function main() {
  const { values } = parseArgs({ options: {
    workload: { type: "string", default: "humans" },
    actors: { type: "string" },
    seed: { type: "string", default: "307" },
  } });
  const { workload } = values;
  assert(["humans", "formations", "contact", "wardrobe"].includes(workload), `Unknown workload ${workload}`);
  const seed = Number(values.seed);
  assert(/^\d+$/.test(values.seed) && Number.isSafeInteger(seed) && seed <= 0xffffffff, "Expected an unsigned 32-bit seed");
  const counts = (values.actors ?? (workload === "formations" ? "100,300" : "1,10,50,100,300")).split(",").map((count) => {
    const value = Number(count);
    assert(/^[1-9]\d*$/.test(count) && Number.isSafeInteger(value), `Invalid actor count ${count}`);
    return value;
  });
  assert(values.actors === undefined || workload === "humans" || workload === "formations", "Actor counts apply to humans and formations");
  const load = measure(() => {
    loadSources();
    const engine = fromRoot("./packages/engine/src/index.ts");
    if (workload === "formations") return {
      engine, render: fromRoot("./packages/render/src/index.ts"),
      archetypes: fromRoot("./packages/archetypes/src/index.ts"), THREE: fromWebsite("three"),
    };
    return {
      engine,
      PlaygroundBodies: fromWebsite("./src/playground/package/PlaygroundBodies.ts").PlaygroundBodies,
      PlaygroundPerformance: fromWebsite("./src/playground/package/PlaygroundPerformance.ts").PlaygroundPerformance,
      checkSceneTakes: workload === "humans" ? undefined : fromWebsite("./build/checkSceneTakes.ts").checkSceneTakes,
    };
  });
  const source = load.value;
  print("module-load", { workload, seed, node: process.version, v8: process.versions.v8, cpu: os.cpus()[0]?.model, ...load.timing });
  if (workload === "formations") {
    for (const count of counts) measureFormation(count, seed, source.engine, source.render, source.archetypes, source.THREE);
  } else if (workload === "wardrobe") {
    if (!measureWardrobe(source.checkSceneTakes)) process.exitCode = 1;
  } else if (workload === "contact") {
    // The published take exercises the shared clasp while one actor supports
    // the other's transition between two seats.
    const job = source.checkSceneTakes.list(["supported-chair-to-bed"])[0];
    measureHuman(source.checkSceneTakes.compose(job), workload, seed, source.engine, source);
  } else {
    for (const count of counts) measureHuman(heroInput(count, seed), workload, seed, source.engine, source);
  }
}

main();
