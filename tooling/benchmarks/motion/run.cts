import type {
  AutoMovieHumanoidBone,
  IAutoMovieFormationDesign,
  IAutoMovieFormationSlotMotion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import type * as THREE from "three";
import type * as Archetypes from "../../../packages/archetypes/src/index";
import type * as Engine from "../../../packages/engine/src/index";
import type * as Motions from "../../../packages/motions/src/index";
import type * as Render from "../../../packages/render/src/index";
import type { checkSceneTakes } from "../../../website/build/checkSceneTakes";
import type { PlaygroundBodies } from "../../../website/src/playground/package/PlaygroundBodies";
import type { PlaygroundPerformance } from "../../../website/src/playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../../../website/src/playground/structures/IPlaygroundComposition";
import type { IOwnerCounters } from "./ownerCounters.cts";
import type { IPresentationTools } from "./presentation.cts";
import type * as StagedCrowd from "./StagedCrowdScenario";

const assert: typeof import("node:assert/strict") = require("node:assert/strict");
const { createHash }: typeof import("node:crypto") = require("node:crypto");
const fs: typeof import("node:fs") = require("node:fs");
const { Module, createRequire }: typeof import("node:module") = require("node:module");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");

// Run from the repository root with PowerShell.
// pnpm --filter @automovie/test-runner exec node (Join-Path $PWD 'tooling/benchmarks/motion/run.cts') --workload humans --actors '1,10,50,100,300' --seed 307
// Use --workload staged-crowd --actors '100,300' --density dense --browser for the animated formation.
// The test workspace supplies esbuild. Sources retain their normal paths and
// the compiler keeps every output in memory.
const benchmarkRoot = path.resolve(__dirname, "../../..");
const root = path.resolve(process.env.AUTOMOVIE_BENCHMARK_SOURCE_ROOT ?? benchmarkRoot);
const fromRoot = createRequire(path.join(root, "package.json"));
const fromWebsite = createRequire(path.join(root, "website/package.json"));
const fromRunner = createRequire(path.resolve("package.json"));
const bones: readonly AutoMovieHumanoidBone[] = [
  "hips", "head", "leftHand", "rightHand", "leftFoot", "rightFoot",
];
const origin = { x: 0, y: 0, z: 0 };
const fps = 60;

type SourceProbe = IOwnerCounters["source"];
type Density = Parameters<typeof StagedCrowd.specifyStagedCrowd>[2];
type GroupMaterial = Parameters<typeof StagedCrowd.specifyStagedCrowd>[3];
type Representation = Parameters<typeof StagedCrowd.buildStagedCrowdPerformance>[1];
type View = "wide" | "moving";

interface ICompilableModule extends NodeJS.Module {
  _compile(code: string, filename: string): void;
}

interface IEsbuild {
  version: string;
  transformSync(content: string, options: { format: "cjs"; loader: "ts" | "tsx"; sourcefile: string; target: string }): { code: string };
  build(options: { absWorkingDir: string; entryPoints: string[]; bundle: boolean; platform: "browser"; target: string; write: false }): Promise<{ outputFiles: { text: string }[] }>;
}

interface ITiming {
  wallMs: number;
  cpuMs: number;
}

interface IFrameTiming extends ITiming {
  frames: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  heapUsedBeforeBytes: number;
  heapUsedAfterBytes: number;
}

interface IMeasured<Value> {
  value: Value;
  timing: ITiming;
}

interface ITestFixture {
  inputHash: string;
  run(): unknown;
}

interface IHumanSource {
  engine: typeof Engine;
  PlaygroundBodies: typeof PlaygroundBodies;
  PlaygroundPerformance: typeof PlaygroundPerformance;
  checkSceneTakes: typeof checkSceneTakes | undefined;
}

interface IOfficeControlSource {
  engine: typeof Engine;
  motions: typeof Motions;
  PlaygroundBodies: typeof PlaygroundBodies;
}

interface IStagedSource {
  engine: typeof Engine;
  stagedCrowd: typeof StagedCrowd;
  THREE: typeof THREE;
}

interface IFormationSource {
  engine: typeof Engine;
  render: typeof Render;
  archetypes: typeof Archetypes;
  THREE: typeof THREE;
}

interface IBrowserOptions {
  density: Density;
  trace: boolean;
  onlyView?: View;
}

interface IWorkloadOptions {
  density: Density;
  groupMaterial: GroupMaterial;
  representation: Representation | "both";
  browser: boolean;
  trace: boolean;
}

function loadSources(observe?: SourceProbe): (name: string) => unknown {
  const { transformSync }: IEsbuild = fromRunner("esbuild");
  const compile = (content: string, file: string): string => transformSync(content, {
    format: "cjs",
    loader: file.endsWith(".tsx") ? "tsx" : "ts",
    sourcefile: file,
    target: "node22",
  }).code;
  const headVirtualRoots: readonly string[] = [
    path.join(benchmarkRoot, "tooling", "benchmarks", "motion"),
    path.join(benchmarkRoot, "tooling", "test-runner", "src", "support"),
  ];
  const isWithin = (base: string, target: string): boolean => {
    const rel = path.relative(base, target);
    return rel === "" || (!rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
  };
  const resolveHeadFallback = (virtualTarget: string): string | undefined => {
    const rel = path.relative(root, virtualTarget);
    if (rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return undefined;
    const candidateBase = path.join(benchmarkRoot, rel);
    if (!headVirtualRoots.some((dir) => isWithin(dir, candidateBase))) return undefined;
    for (const suffix of ["", ".ts", ".tsx", ".cts", `${path.sep}index.ts`, `${path.sep}index.tsx`]) {
      const candidate = candidateBase + suffix;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile())
        return path.join(root, path.relative(benchmarkRoot, candidate));
    }
    return undefined;
  };
  if (root !== benchmarkRoot) {
    const moduleInternals = Module as typeof Module & {
      _resolveFilename(
        request: string,
        parent: NodeJS.Module | undefined,
        isMain: boolean,
        options?: unknown,
      ): string;
    };
    const originalResolve = moduleInternals._resolveFilename;
    moduleInternals._resolveFilename = (
      request: string,
      parent: NodeJS.Module | undefined,
      isMain: boolean,
      options?: unknown,
    ): string => {
      try {
        return originalResolve.call(moduleInternals, request, parent, isMain, options);
      } catch (error: unknown) {
        if (
          (error as NodeJS.ErrnoException).code === "MODULE_NOT_FOUND" &&
          parent?.filename !== undefined &&
          request.startsWith(".") &&
          isWithin(root, parent.filename)
        ) {
          const fallback = resolveHeadFallback(path.resolve(path.dirname(parent.filename), request));
          if (fallback !== undefined) return fallback;
        }
        throw error;
      }
    };
  }
  for (const extension of [".ts", ".tsx"]) {
    const native = require.extensions[extension];
    require.extensions[extension] = (module: NodeJS.Module, file: string): void => {
      const relative = path.relative(root, file);
      if (
        relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ||
        relative.split(path.sep).includes("node_modules")
      ) {
        assert(native, `No installed TypeScript loader for ${file}`);
        return native(module, file);
      }
      const sourceFile =
        root !== benchmarkRoot && !fs.existsSync(file)
          ? path.join(benchmarkRoot, relative)
          : file;
      const content = fs.readFileSync(sourceFile, "utf8");
      (module as ICompilableModule)._compile(
        compile(observe === undefined ? content : observe(relative, content), file),
        file,
      );
    };
  }
  // Both arms execute the head's benchmark fixture while relative and
  // workspace imports resolve from the selected revision.
  return (name: string): unknown => {
    const filename = path.join(root, "tooling/benchmarks/motion", name);
    if (root === benchmarkRoot) return fromRoot(filename);
    const content = fs.readFileSync(path.join(__dirname, name), "utf8");
    const module = new Module(filename) as ICompilableModule;
    module.filename = filename;
    module.paths = createRequire(filename).resolve.paths("three")!;
    module._compile(compile(content, filename), filename);
    return module.exports;
  };
}

function measure<Value>(run: () => Value): IMeasured<Value> {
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

function print(stage: string, fields: object): void {
  console.log(JSON.stringify({ stage, ...fields }));
}

function hash(value: string | NodeJS.ArrayBufferView): string {
  return createHash("sha256").update(value).digest("hex");
}

function evidenceJson(value: unknown): string {
  return JSON.stringify(value, (_, item) => {
    if (item === undefined) return { $undefined: true };
    if (Object.is(item, -0)) return { $number: "-0" };
    if (typeof item === "number" && !Number.isFinite(item))
      return { $number: String(item) };
    return item;
  });
}

const testFixtures = {
  "selective-set-down": "selectiveSetDown",
  monkey: "monkeyTraverse",
};
type TestWorkload = keyof typeof testFixtures;

// Gallery scenes whose every take the head must accept.
const galleryScenes = {
  wardrobe: ["wardrobe-change"],
  dojo: ["dojo"],
  vehicles: ["a-bicycle-ride", "a-scooter-ride", "a-motorcycle-ride"],
};
type GalleryWorkload = keyof typeof galleryScenes;

function isTestWorkload(workload: string): workload is TestWorkload {
  return Object.hasOwn(testFixtures, workload);
}

function isGalleryWorkload(workload: string): workload is GalleryWorkload {
  return Object.hasOwn(galleryScenes, workload);
}

// Both arms run the head's workload against their own packages.
function loadTestFixture(workload: TestWorkload, benchmark: (name: string) => unknown): ITestFixture {
  const name = testFixtures[workload];
  const file = `workloads/${name}.ts`;
  return {
    inputHash: hash(fs.readFileSync(path.join(__dirname, file), "utf8").replaceAll("\r\n", "\n")),
    run: (benchmark(file) as Record<string, ITestFixture["run"]>)[name],
  };
}

async function measureTestFixture(workload: TestWorkload, { fixture, motions }: { fixture: ITestFixture; motions: typeof Motions }): Promise<void> {
  const methods = ["pose", "bones", "prop", "site", "segments"] as const;
  type Method = typeof methods[number];
  type Reader = (this: Motions.AutoMovieMotionHumanPerformance, ...args: unknown[]) => unknown;
  const prototype = motions.AutoMovieMotionHumanPerformance.prototype as unknown as Record<Method, Reader>;
  const originals = methods.map((method) => prototype[method]);
  const values = new Map(methods.map((method) => [method, { count: 0, digest: createHash("sha256") }]));
  const note = (method: Method, args: unknown, value: unknown): void => {
    const evidence = values.get(method)!;
    ++evidence.count;
    evidence.digest.update(evidenceJson([args, value]) + "\n");
  };
  function observedSegments(segments: readonly IAutoMovieMotionHumanSegment[]) {
    return segments.map((segment) => ({
      entryTime: segment.entryTime,
      // Preserve this observation slot when loading a comparison revision.
      start: "start" in segment ? segment.start : undefined,
      end: segment.end,
      offset: segment.offset,
      anchors: segment.anchors,
      endOfMotion: segment.motion.end,
      events: segment.motion.events,
      contacts: segment.motion.contacts,
    }));
  }
  for (const [index, method] of methods.entries()) {
    prototype[method] = function (...args: unknown[]): unknown {
      const value = originals[index].apply(this, args);
      if (method === "segments") {
        note(method, args, observedSegments(value as readonly IAutoMovieMotionHumanSegment[]));
        return value;
      }
      const sample = value as (...parameters: unknown[]) => unknown;
      return (...parameters: unknown[]): unknown => {
        const result = sample(...parameters);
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

function frames(duration: number): number[] {
  const times = [];
  for (let index = 0; index / fps < duration; ++index) times.push(index / fps);
  times.push(duration);
  return times;
}

function measureFrames(read: (time: number) => void, times: readonly number[]): IFrameTiming {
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
  const percentile = (fraction: number): number =>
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

function verifySeekOrder(read: (time: number) => string, duration: number, boundaries: readonly number[], seed: number, seededValue: typeof Engine.AutoMovieEngineMath.seededValue): string {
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

function heroInput(count: number, seed: number): IPlaygroundComposition {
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

function measureComposition(composition: IPlaygroundComposition, workload: string, seed: number, source: IHumanSource, inputHash?: string): void {
  measureHuman(composition, workload, seed, source, () => source.PlaygroundPerformance.build(composition).performance, inputHash);
}

function measureHuman(
  composition: Pick<IPlaygroundComposition, "objects"> & { performers: readonly Pick<IPlaygroundComposition["performers"][number], "subject" | "body">[] },
  workload: string,
  seed: number,
  { engine, PlaygroundBodies }: Pick<IHumanSource, "engine" | "PlaygroundBodies">,
  prepare: () => Motions.AutoMovieMotionHumanPerformance,
  inputHash: string = hash(JSON.stringify(composition)),
): void {
  const count = composition.performers.length;
  print("start", { workload, count, inputHash });
  const bodies = new Set(composition.performers.map(({ body }) => body));
  const fixture = measure(() => {
    for (const body of bodies) PlaygroundBodies.get(body);
  });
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
  const featured = workload === "contact" || workload === "office" || workload === "office-40";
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
  const verify = measure(() => verifySeekOrder((time) => hash(evidenceJson(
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

function measureOfficeControl(seed: number, source: IOfficeControlSource): void {
  const { motions, PlaygroundBodies } = source;
  const subject = "reader";
  const performers = [{ subject, body: "m1" }];
  const input = { seed: String(seed), performers, actions: 40, spanSeconds: 1 };
  function stand(context: IAutoMovieMotionHumanActionContext) {
    const phases = motions.AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "opening", length: 0.5, fixed: true, event: false },
        { name: "middle", length: 0.5, fixed: true, event: true },
      ],
    });
    const { translation: position, rotation } = context.entry.pose.root!;
    const root = { position, rotation };
    const base = motions.AutoMovieMotionHumanPose.root(context, {
      phases, frame: "world", keys: [{ time: "start", root }, { time: "end", root }],
    });
    return motions.AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] });
  }
  const prepare = () => {
    let chain = motions.AutoMovieMotionHumanChain.subject(subject);
    for (let i = 0; i < input.actions; ++i) chain = chain.play({ name: "stand", template: stand, params: {} });
    return new motions.AutoMovieMotionHumanPerformance({
      seed: input.seed,
      performers: [{ subject, body: PlaygroundBodies.get("m1").body, at: origin, yaw: 0, proficiency: { type: "level", level: "trained" } }],
      composition: chain.node,
    });
  };
  measureHuman(input, "office-40", seed, source, prepare);
}

function isInstanceMesh(child: THREE.Object3D): child is THREE.InstancedMesh {
  return "isInstancedMesh" in child && child.isInstancedMesh === true;
}

function measureFormation(count: number, seed: number, { engine, render, archetypes, THREE }: IFormationSource): void {
  const workload = "formations";
  const fixture = measure(() => archetypes.AutoMovieArchetypeBox.create({ id: "crowd-proxy" }, seed));
  const model = fixture.value;
  const files = Math.min(20, count);
  const design: IAutoMovieFormationDesign = {
    id: "crowd", model: model.id, count,
    layout: { kind: "line", files, ranks: Math.ceil(count / files), spacing: { lateral: 1, depth: 1 } },
    anchor: origin, facingDeg: 0, seed, capabilities: [], heroOverrides: [],
  };
  const before = { present: true, offset: origin, facingOffsetDeg: 0 };
  const slotMotions: IAutoMovieFormationSlotMotion[] = [{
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
  const update = (time: number): void => runtime.update(camera, 1080, time);
  const duration = 3;
  try {
    const meshes = runtime.object.children.filter(isInstanceMesh);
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

function measureGallery(
  workload: "office" | GalleryWorkload,
  checkSceneTakes: typeof import("../../../website/build/checkSceneTakes").checkSceneTakes,
  takes: readonly {
    job: checkSceneTakes.ITakeJob;
    composition: IMeasured<IPlaygroundComposition>;
    inputHash?: string;
  }[],
): boolean {
  const { TakeCompute }: typeof import("../../../website/src/takes/package/TakeCompute") = fromWebsite("./src/takes/package/TakeCompute.ts");
  const { BakedTake }: typeof import("../../../website/src/baked/BakedTake") = fromWebsite("./src/baked/BakedTake.ts");
  const { sceneChecks }: typeof import("../../../website/build/sceneChecks") = fromWebsite("./build/sceneChecks.ts");
  const { SCENE_FPS }: typeof import("../../../website/src/scenes/SCENE_FPS") = fromWebsite("./src/scenes/SCENE_FPS.ts");
  let accepted = true;
  for (const { job, composition, inputHash = hash(JSON.stringify(composition.value)) } of takes) {
    print(workload === "office" ? "gallery-start" : "start", {
      workload, job, inputHash, sceneSeed: composition.value.seed,
    });
    let observed: { preparationMs: number; samplingMs: number; packingMs: number } | null = null;
    let built: Motions.AutoMovieMotionHumanPerformance | undefined;
    const take = measure(() => TakeCompute.take(composition.value, SCENE_FPS, (performance, preparationMs, samplingMs, packingMs) => {
      built = performance;
      observed = { preparationMs, samplingMs, packingMs };
    }));
    const result = take.value;
    const encoded = measure(() => "track" in result ? BakedTake.encode(result) : undefined);
    const verdict = measure(() => sceneChecks.judge(job, checkSceneTakes.admit(job, composition.value, result, built, encoded.value)));
    if (verdict.value !== null) accepted = false;
    const outputHash = encoded.value === undefined ? undefined : hash(encoded.value);
    print(workload === "office" ? "office-acceptance" : "result", {
      workload, job, inputHash, fps: SCENE_FPS,
      compose: composition.timing, take: take.timing, observed, encode: encoded.timing,
      verify: verdict.timing, judgment: verdict.value,
      outputHash,
      result: !("track" in result) ? result : { hash: outputHash, duration: result.duration, frames: result.track.frames },
    });
  }
  return accepted;
}

function measureOffice(
  source: IHumanSource,
  checkSceneTakes: NonNullable<IHumanSource["checkSceneTakes"]>,
  seed: number,
  verifyGallery: boolean,
): boolean {
  const job = checkSceneTakes.list(["office"])[0]!;
  const composition = measure(() => checkSceneTakes.compose(job));
  const inputHash = hash(JSON.stringify(composition.value));
  try {
    measureComposition(composition.value, "office", seed, source, inputHash);
  } catch (error: unknown) {
    const { PlaygroundChain }: typeof import("../../../website/src/playground/package/PlaygroundChain") =
      fromWebsite("./src/playground/package/PlaygroundChain.ts");
    if (!(error instanceof PlaygroundChain.MissingAction)) throw error;
    print("office-refusal", {
      job, inputHash,
      kind: "missing-action", action: error.action, reason: error.message,
    });
    return false;
  }
  return !verifyGallery || measureGallery("office", checkSceneTakes, [{ job, composition, inputHash }]);
}

function measureStagedCrowd(specification: StagedCrowd.IStagedCrowdSpecification, representation: Representation, source: IStagedSource): void {
  const { engine, stagedCrowd } = source;
  const inputHash = hash(JSON.stringify(specification));
  print("start", { workload: "staged-crowd", count: specification.count, representation, inputHash, groupMaterial: specification.groupMaterial });
  const fixture = measure(() => stagedCrowd.prepareStagedCrowdBodies(specification));
  const cold = measure(() => stagedCrowd.buildStagedCrowdPerformance(specification, representation, fixture.value));
  const { performance: staged, people, groupPeople, groups, articulated } = cold.value;
  const bind = measure(() => people.map(({ subject }) => staged.preparePerformer(subject).prepareBones(bones)));
  const contacts = staged.frame({ people: groupPeople.map(({ subject }) => ({ subject, contacts: true })) });
  assert.equal(contacts.success, true, JSON.stringify(contacts));
  const expectedWindows = groups.flatMap(({ contacts }) => contacts);
  assert.equal(contacts.value.contacts.length, 2 * expectedWindows.length);
  const edges = [...new Set(expectedWindows.flatMap(({ start, end }) => [start, end]))];
  let maxSiteGap = 0;
  let minimumHeadTurn = Infinity;
  for (const subject of articulated) {
    const read = staged.preparePerformer(subject).prepareBones(["head"]);
    const rotation = (time: number) => read(time)[engine.AutoMovieEngineBoneIndex.head]!.worldRotation;
    const angle = engine.AutoMovieEngineQuaternion.angle(rotation(0), rotation(4.5));
    assert.ok(Math.abs(angle - 0.8 * Math.PI / 180) <= 1e-8, `Unexpected certified head turn for ${subject}: ${angle}`);
    minimumHeadTurn = Math.min(minimumHeadTurn, angle);
  }
  for (const time of [...edges, ...expectedWindows.map(({ start, end }) => (start + end) / 2)]) {
    const active: readonly IAutoMovieMotionHumanPerformance.IDisplayedContact[] = contacts.value(time).people.flatMap(
      (person) => person.contacts?.active ?? [],
    );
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
  const cues = people.map(({ subject }): [string, number[]] => [subject, staged.segments(subject).flatMap(
    ({ entryTime, end, offset, motion }) => [entryTime, end, ...motion.events.map(({ time }) => offset + time)],
  )]);
  // Sample all actors together at the featured actors' boundaries and the
  // formation phases. Hash every actor's own boundaries once to avoid an N² replay.
  const stageSubjects = new Set(specification.motion.performers.map(({ subject }) => subject));
  const bounds = cues.filter(([subject]) => stageSubjects.has(subject)).flatMap(([, seconds]) => seconds);
  const phases = specification.formations[0].motions.flatMap(({ start, end }) => [start, end]);
  const verify = measure(() => verifySeekOrder(
    (time) => hash(evidenceJson({ bones: bind.value.map((read) => read(time)), contacts: contacts.value(time) })),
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
    maxSiteGap, articulatedPeople: articulated.length, minimumHeadTurnRadians: minimumHeadTurn,
    fixture: fixture.timing, firstPrepare: cold.timing, bind: bind.timing, sample, verify: verify.timing,
  });
  if (representation === "instanced") {
    verifyStagedFormations(specification, source, inputHash);
    const refusal = measure(() => stagedCrowd.verifyStagedCrowdRefusal(fixture.value, specification.duration));
    assert.equal(refusal.value.time, 4.5);
    assert("first" in refusal.value && "second" in refusal.value, "Expected the refused collision pair");
    const endpoints = [refusal.value.first, refusal.value.second].map((endpoint) => {
      assert(typeof endpoint === "object" && endpoint !== null && "subject" in endpoint && "bone" in endpoint,
        "Expected a subject and bone at each refused endpoint");
      return { subject: endpoint.subject, bone: endpoint.bone };
    });
    assert.deepEqual(
      endpoints,
      [{ subject: "contact-0-0", bone: "hips" }, { subject: "contact-0-2", bone: "hips" }],
    );
    print("contact-refusal", {
      count: specification.count, groupMaterial: specification.groupMaterial,
      timing: refusal.timing, witness: refusal.value,
    });
  }
}

function verifyStagedFormations(specification: StagedCrowd.IStagedCrowdSpecification, source: IStagedSource, inputHash: string): void {
  const { stagedCrowd, THREE } = source;
  const built = measure(() => stagedCrowd.buildStagedFormations(specification));
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 150);
  camera.position.set(12, 49, 70);
  camera.lookAt(12, 0, 14);
  camera.updateMatrixWorld();
  const counts = specification.formations.map(({ design }) => design.count);
  try {
    const matrices = built.value.flatMap(({ object }) => object.children
      .filter(isInstanceMesh)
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
      workload: "staged-crowd", count: specification.count, groupMaterial: specification.groupMaterial,
      inputHash, anonymous: counts.reduce((a, b) => a + b, 0),
      build: built.timing, verify: verified.timing, outputHash: verified.value,
      instanceBuffers: matrices.length, animatedTextureSources: textures.length, samples,
    });
  } finally {
    for (const runtime of built.value) runtime.dispose();
  }
}

interface IPlaybackOptions {
  count: number;
  seed: number;
  density: Density;
  groupMaterial: GroupMaterial;
  representation: Representation;
  view: View;
  warmup: number;
}

interface IPlaybackSummary {
  renderer: string;
  softwareRenderer: boolean;
}

async function playStagedCrowds(
  specifications: readonly Pick<StagedCrowd.IStagedCrowdSpecification, "count" | "seed" | "groupMaterial">[],
  representations: readonly Representation[],
  { density, trace, onlyView }: IBrowserOptions,
): Promise<void> {
  const { build }: IEsbuild = fromRunner("esbuild");
  const { chromium }: typeof import("playwright-core") = fromWebsite("playwright-core");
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
    for (const { count, seed, groupMaterial } of specifications) {
      for (const representation of representations) {
        const views: View[] = onlyView === undefined ? ["wide", "moving"] : [onlyView];
        for (const view of views) {
          const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
          try {
            await page.setContent("<!doctype html><title>Staged crowd benchmark</title><body style='margin:0;overflow:hidden'><canvas style='display:block;width:1920px;height:1080px'></canvas></body>");
            await page.addScriptTag({ content: bundle.outputFiles[0].text });
            const evaluate = () => page.evaluate(
              (options: IPlaybackOptions): Promise<IPlaybackSummary> => (globalThis as typeof globalThis & {
                playStagedCrowdBenchmark(input: IPlaybackOptions): Promise<IPlaybackSummary>;
              }).playStagedCrowdBenchmark(options),
              { count, seed, density, groupMaterial, representation, view, warmup: 120 },
            );
            const input = { workload: "staged-crowd", count, seed, density, groupMaterial, representation, view, browser: browser.version() };
            if (!trace || onlyView === undefined) print("browser", { ...input, ...await evaluate() });
            if (trace) {
              const { measurePresentation }: IPresentationTools = require("./presentation.cts");
              const { playback, ...presentation } = await measurePresentation(page, evaluate);
              if (onlyView !== undefined) print("browser", { ...input, traced: true, ...playback });
              const { renderer, softwareRenderer } = playback;
              print("browser-presentation", { ...input, renderer, softwareRenderer, ...presentation });
            }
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

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    workload: { type: "string", default: "humans" },
    actors: { type: "string" },
    seed: { type: "string", default: "307" },
    density: { type: "string", default: "sparse" },
    "group-material": { type: "string", default: "canonical" },
    representation: { type: "string", default: "both" },
    browser: { type: "boolean", default: false },
    "browser-only": { type: "string" },
    "presentation-trace": { type: "boolean", default: false },
    "owner-counts": { type: "boolean", default: false },
  } });
  const { workload, density, representation, "group-material": groupMaterial, "presentation-trace": trace } = values;
  assert(["humans", "formations", "contact", "office", "office-40", "staged-crowd", ...Object.keys(testFixtures), ...Object.keys(galleryScenes)].includes(workload), `Unknown workload ${workload}`);
  assert(density === "sparse" || density === "dense", "Expected sparse or dense contact density");
  assert(groupMaterial === "canonical" || groupMaterial === "markers", "Expected canonical or marker contact material");
  assert(representation === "individual" || representation === "instanced" || representation === "both", "Unknown crowd representation");
  const onlyView = values["browser-only"];
  assert(onlyView === undefined || onlyView === "wide" || onlyView === "moving", "Expected a wide or moving browser view");
  const browser = values.browser || onlyView !== undefined;
  assert(!browser || workload === "staged-crowd", "Browser measurement applies to the staged crowd");
  assert(!values["presentation-trace"] || browser, "Presentation tracing requires browser playback");
  assert(!browser || root === benchmarkRoot, "The browser benchmark requires the fixture and browser bundle in the same checkout");
  const seed = Number(values.seed);
  assert(/^\d+$/.test(values.seed) && Number.isSafeInteger(seed) && seed <= 0xffffffff, "Expected an unsigned 32-bit seed");
  const populations = workload === "formations" || workload === "staged-crowd";
  const counts = (values.actors ?? (populations ? "100,300" : "1,10,50,100,300")).split(",").map((count) => {
    const value = Number(count);
    assert(/^[1-9]\d*$/.test(count) && Number.isSafeInteger(value), `Invalid actor count ${count}`);
    return value;
  });
  assert(values.actors === undefined || workload === "humans" || populations, "Actor counts apply to humans and formations");
  if (onlyView !== undefined) {
    const inputs = counts.map((count): Pick<IPlaybackOptions, "count" | "seed" | "groupMaterial"> => (
      { count, seed, groupMaterial }
    ));
    const representations: Representation[] = representation === "both" ? ["individual", "instanced"] : [representation];
    await playStagedCrowds(inputs, representations, { density, trace, onlyView });
    return;
  }
  assert(!values["owner-counts"] || ["office", "office-40", "monkey", "selective-set-down"].includes(workload), "No owner probes are defined for this workload");
  const diagnostics: IOwnerCounters | undefined = values["owner-counts"]
    ? require("./ownerCounters.cts").prepareOwnerCounters(workload)
    : undefined;
  try {
    await runWorkload({ density, groupMaterial, representation, browser: values.browser, trace }, workload, seed, counts, diagnostics?.source);
  } finally {
    if (diagnostics !== undefined) print("owner-counts", { workload, ...diagnostics.result() });
  }
}

async function runWorkload(values: IWorkloadOptions, workload: string, seed: number, counts: readonly number[], observe?: SourceProbe): Promise<void> {
  const load = measure(() => {
    const benchmark = loadSources(observe);
    const engine: typeof Engine = fromRoot("./packages/engine/src/index.ts");
    if (workload === "staged-crowd") return {
      kind: "stage" as const, engine, stagedCrowd: benchmark("StagedCrowdScenario.ts") as typeof StagedCrowd, THREE: fromWebsite("three"),
    };
    if (workload === "formations") return {
      kind: "formation" as const, engine, render: fromRoot("./packages/render/src/index.ts"),
      archetypes: fromRoot("./packages/archetypes/src/index.ts"), THREE: fromWebsite("three"),
    };
    if (isTestWorkload(workload)) return {
      kind: "test" as const, workload, fixture: loadTestFixture(workload, benchmark), motions: fromRoot("./packages/motions/src/index.ts"),
    };
    if (workload === "office-40") return {
      kind: "office-control" as const, engine, motions: fromRoot("./packages/motions/src/index.ts"),
      PlaygroundBodies: fromWebsite("./src/playground/package/PlaygroundBodies.ts").PlaygroundBodies,
    };
    return {
      kind: "humans" as const, engine,
      PlaygroundBodies: fromWebsite("./src/playground/package/PlaygroundBodies.ts").PlaygroundBodies,
      PlaygroundPerformance: fromWebsite("./src/playground/package/PlaygroundPerformance.ts").PlaygroundPerformance,
      checkSceneTakes: workload === "humans" ? undefined : fromWebsite("./build/checkSceneTakes.ts").checkSceneTakes,
    };
  });
  const source = load.value;
  print("module-load", {
    workload, seed, node: process.version, v8: process.versions.v8,
    esbuild: (fromRunner("esbuild") as IEsbuild).version, cpu: os.cpus()[0]?.model, ...load.timing,
  });
  if (source.kind === "stage") {
    const specifications = counts.map((count) => source.stagedCrowd.specifyStagedCrowd(count, seed, values.density, values.groupMaterial));
    const representations: Representation[] = values.representation === "both" ? ["individual", "instanced"] : [values.representation];
    for (const spec of specifications)
      for (const representation of representations) {
        try {
          measureStagedCrowd(spec, representation, source);
        } catch (error) {
          process.exitCode = 1;
          const refusal = error as { kind?: string; axis?: string; reason?: string } | undefined;
          print("scenario-rejection", {
            workload, count: spec.count, representation, groupMaterial: spec.groupMaterial,
            kind: refusal?.kind, axis: refusal?.axis, reason: refusal?.reason ?? String(error),
          });
          console.error(error);
        }
      }
    if (values.browser) await playStagedCrowds(specifications, representations, {
      density: values.density, trace: values.trace,
    });
  } else if (source.kind === "formation") {
    for (const count of counts) measureFormation(count, seed, source);
  } else if (source.kind === "test") {
    await measureTestFixture(source.workload, source);
  } else if (source.kind === "office-control") {
    measureOfficeControl(seed, source);
  } else if (source.checkSceneTakes !== undefined) {
    const takeSource: NonNullable<IHumanSource["checkSceneTakes"]> = source.checkSceneTakes;
    if (isGalleryWorkload(workload)) {
      const jobs = takeSource.list(galleryScenes[workload]);
      print("gallery-jobs", { workload, jobs });
      const takes = jobs.map((job) => ({
        job, composition: measure(() => takeSource.compose(job)),
      }));
      if (!measureGallery(workload, takeSource, takes)) process.exitCode = 1;
    } else if (workload === "office") {
      if (!measureOffice(source, takeSource, seed, observe === undefined))
        process.exitCode = 1;
    } else {
      // The published contact take exercises a clasp across a supported seat change.
      const job = takeSource.list(["supported-chair-to-bed"])[0]!;
      measureComposition(takeSource.compose(job), workload, seed, source);
    }
  } else {
    for (const count of counts) measureComposition(heroInput(count, seed), workload, seed, source);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
