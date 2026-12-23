import { AutoMovieCompiler } from "@automovie/compiler";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import { AutoMovieViewer } from "@automovie/viewer";
import * as THREE from "three";

import { StagedCrowdScenario } from "./StagedCrowdScenario";

type Density = Parameters<typeof StagedCrowdScenario.specifyStagedCrowd>[2];
type GroupMaterial = Parameters<typeof StagedCrowdScenario.specifyStagedCrowd>[3];
type Representation = Parameters<typeof StagedCrowdScenario.buildStagedCrowdPerformance>[1];
type View = "wide" | "moving";

interface IOptions {
  count: number;
  seed: number;
  density: Density;
  groupMaterial: GroupMaterial;
  representation: Representation;
  view: View;
  warmup: number;
}

interface IGpuTimer {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

async function play(options: IOptions) {
  const canvas = document.querySelector("canvas");
  if (canvas === null) throw new Error("The benchmark canvas is missing");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc3c9ce);
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 150);
  scene.add(new THREE.HemisphereLight(0xf5faff, 0x6b6048, 2));
  const light = new THREE.DirectionalLight(0xfff5e6, 2);
  light.position.set(10, 16, 11);
  scene.add(light);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150),
    new THREE.MeshStandardMaterial({ color: 0xa7a395 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const started = performance.now();
  const spec = StagedCrowdScenario.specifyStagedCrowd(
    options.count,
    options.seed,
    options.density,
    options.groupMaterial,
  );
  const frames = Math.round(spec.duration * 60) + 1;
  const contact = StagedCrowdScenario.prepareStagedCrowdBodies(spec);
  const fixtureReady = performance.now();
  const { performance: staged, people, groupPeople } = StagedCrowdScenario.buildStagedCrowdPerformance(
    spec,
    options.representation,
    contact, true,
  );
  const prepared = performance.now();
  const read = (filmSecond: number) => {
    const result = staged.read({ filmSecond });
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    return result.value.performers;
  };
  const opening = read(0);
  const compiler = new AutoMovieCompiler();
  function bind() {
    try {
      return people.map(({ subject, body }, index) => {
        const source = PlaygroundBodies.source(body, body);
        const bones = compiler.model.product(source, { type: "polygonBind" });
        if (!bones.success) throw new Error(JSON.stringify(bones.errors));
        const actor = opening[index]!;
        if (actor.id !== subject || !actor.polygon)
          throw new Error(`Missing polygon for ${subject}`);
        const drawing = AutoMovieRenderHumanPolygon.build({
          bones: [...bones.value], posed: [...actor.polygon],
        });
        // The reader has already applied spawn and pose.root in Human axes.
        const reflected = new THREE.Group();
        reflected.applyMatrix4(
          new THREE.Matrix4().fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]),
        );
        reflected.add(drawing.object);
        scene.add(reflected);
        return { subject, drawing };
      });
    } finally {
      compiler.close();
    }
  }
  const readers = bind();
  const formations = options.representation === "instanced"
    ? StagedCrowdScenario.buildStagedFormations(spec)
    : [];
  for (const formation of formations) scene.add(formation.object);
  const built = performance.now();

  const featured = spec.motion.performers.length + groupPeople.length;
  const punches = spec.motion.performers.map(({ subject }) => {
    for (let index = staged.actions.length - 1; index >= 0; --index) {
      const action = staged.actions[index]!;
      if (action.performer === subject) return action;
    }
    throw new Error(`Missing staged action for ${subject}`);
  });
  const projection = new THREE.Vector3();
  const overlappingVisible = { choreographyAndContact: 0, withFormation: 0 };
  let minimumFramed = people.length;
  const phases = spec.formations[0]!.motions;
  let phase = -1;
  const callbacks: number[] = [];
  const poses: number[] = [];
  const fkPlacements: number[] = [];
  const formationUpdates: number[] = [];
  const submissions: number[] = [];
  const drawCalls: number[] = [];
  const triangles: number[] = [];
  const near: number[] = [];
  const far: number[] = [];
  const culled: number[] = [];
  const dirtyMatrices: number[] = [];
  const phaseSamples: number[] = [];
  const matrixBuffers = formations.flatMap(({ object }) => object.children
    .filter((child): child is THREE.InstancedMesh => (child as THREE.InstancedMesh).isInstancedMesh === true)
    .map(({ instanceMatrix }) => ({ attribute: instanceMatrix, version: instanceMatrix.version })));
  const gpu: { time: number; ms: number }[] = [];
  const queries: { time: number; query: WebGLQuery }[] = [];
  let context: WebGL2RenderingContext;
  let timer: IGpuTimer | null = null;
  let disjointQueries = false;
  let previous: number | undefined;
  let measureStarted: number | undefined;
  let lastInput = -1;
  let skippedInputs = 0;
  let frame = 0;
  let handle: AutoMovieViewer.IHandle;
  try {
    await new Promise<undefined>((resolve, reject) => {
      handle = AutoMovieViewer.mount(canvas, scene, camera, () => {
        try {
          const entered = performance.now();
          const measuring = frame++ >= options.warmup;
          if (measuring && measureStarted === undefined) {
            measureStarted = entered;
            performance.mark("automovie.stagedCrowd.begin");
          }
          if (measuring && previous !== undefined)
            callbacks.push(entered - previous);
          previous = entered;
          collectQueries(context);
          const sample = measureStarted === undefined
            ? frame - 1
            : Math.min(frames - 1, Math.floor((entered - measureStarted) * 60 / 1000));
          if (measuring && sample === lastInput) return true;
          if (measuring) {
            skippedInputs += sample - lastInput - 1;
            lastInput = sample;
          }
          const shown = Math.min(sample / 60, spec.duration);
          if (measuring) {
            const next = phases.findIndex(({ end }) => shown < end);
            const current = next < 0 ? phases.length - 1 : next;
            if (current !== phase) {
              phase = current;
              performance.mark(`automovie.stagedCrowd.phase.${phase}`);
            }
          }
          if (options.view === "wide") {
            camera.position.set(12, 49, 70);
            camera.lookAt(12, 0, 14);
          } else {
            const progress = Math.min(1, shown / spec.duration);
            camera.position.set(-10 + 35 * progress, 18 + 8 * progress, 18 + 33 * progress);
            camera.lookAt(-3 + 18 * progress, 0.8, 8 + 3 * progress);
          }
          camera.updateMatrixWorld();
          const poseStarted = performance.now();
          const values = read(shown);
          const sampled = performance.now();
          for (const [index, { drawing, subject }] of readers.entries()) {
            const actor = values[index]!;
            if (actor.id !== subject || !actor.polygon)
              throw new Error(`Missing polygon for ${subject} at ${shown}`);
            const compression = actor.motion?.pose.compression;
            drawing.setPose({
              posed: [...actor.polygon],
              ...(compression === undefined ? {} : { compression }),
            });
          }
          const materialized = performance.now();
          for (const formation of formations)
            formation.update(camera, 1080, shown);
          const placed = performance.now();
          const query = measuring && timer !== null && queries.length < 64 ? context.createQuery() : null;
          if (timer !== null && query !== null)
            context.beginQuery(timer.TIME_ELAPSED_EXT, query);
          try {
            handle.renderer.render(scene, camera);
          } finally {
            if (timer !== null && query !== null) {
              context.endQuery(timer.TIME_ELAPSED_EXT);
              queries.push({ time: shown, query });
            }
          }
          const submitted = performance.now();
          handle.completeFrame(shown);
          if (measuring) {
            poses.push(sampled - poseStarted);
            fkPlacements.push(materialized - sampled);
            formationUpdates.push(placed - materialized);
            submissions.push(submitted - placed);
            drawCalls.push(handle.renderer.info.render.calls);
            triangles.push(handle.renderer.info.render.triangles);
            const nearby = formations.reduce((sum, { stats }) => sum + stats.visible["near"]!, 0);
            const distant = formations.reduce((sum, { stats }) => sum + stats.visible["far"]!, 0);
            near.push(nearby);
            far.push(distant);
            culled.push(formations.reduce((sum, { stats }) => sum + stats.culled, 0));
            let framed = 0;
            let framedFeatured = 0;
            for (const [index, { root }] of values.entries()) {
              const { x, y, z } = root.position;
              projection.set(x, y + 1, z).project(camera);
              if (
                Math.abs(projection.x) > 1 || Math.abs(projection.y) > 1 || Math.abs(projection.z) > 1
              )
                continue;
              ++framed;
              if (index < featured) ++framedFeatured;
            }
            minimumFramed = Math.min(minimumFramed, framed);
            if (shown >= 2 && shown < 7 && framedFeatured === featured &&
                punches.some(({ entry, interval }) => shown >= entry && shown < interval.end)) {
              ++overlappingVisible.choreographyAndContact;
              if (nearby + distant + framed - framedFeatured > 0)
                ++overlappingVisible.withFormation;
            }
            let dirtyBytes = 0;
            for (const buffer of matrixBuffers) {
              if (buffer.attribute.version !== buffer.version)
                dirtyBytes += buffer.attribute.array.byteLength;
              buffer.version = buffer.attribute.version;
            }
            dirtyMatrices.push(dirtyBytes);
            phaseSamples.push(shown);
          }
          if (measuring && sample === frames - 1) {
            performance.mark("automovie.stagedCrowd.end");
            resolve(undefined);
          }
          return true;
        } catch (error) {
          reject(error);
          return true;
        }
      }, { pixelRatio: 1 });
      context = handle.renderer.getContext() as WebGL2RenderingContext;
      timer = context.getExtension("EXT_disjoint_timer_query_webgl2") as IGpuTimer | null;
    });
    collectQueries(context!);
    const debug = context!.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(
      context!.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context!.RENDERER),
    );
    return {
      renderer,
      softwareRenderer: /swiftshader|llvmpipe|software/i.test(renderer),
      maxTextureSize: context!.getParameter(context!.MAX_TEXTURE_SIZE) as number,
      fixtureMs: fixtureReady - started,
      preparationMs: prepared - fixtureReady,
      displayBindingMs: built - prepared,
      viewport: [canvas.width, canvas.height],
      playbackMs: measureStarted === undefined ? null : previous! - measureStarted,
      authoredInputs: frames,
      renderedInputs: poses.length,
      skippedInputs,
      minimumFramedNamedActors: minimumFramed,
      overlappingVisible,
      callbackIntervalsMs: percentiles(callbacks),
      poseMs: percentiles(poses),
      poseScope: "Cast read including world polygon placements",
      fkPlacementMs: percentiles(fkPlacements),
      formationPlacementCullMs: percentiles(formationUpdates),
      cpuSubmissionMs: percentiles(submissions),
      gpuMs: measuredGpu(gpu.map(({ ms }) => ms)),
      timerQuerySupported: timer !== null,
      timerDisjoint: disjointQueries,
      gpuTimerSamples: gpu.length,
      drawCalls: range(drawCalls),
      triangles: range(triangles),
      visibleNear: range(near),
      visibleFar: range(far),
      culled: range(culled),
      gaitTextures: formations.flatMap((formation) => formation.describeTextureSources()),
      phases: phases.map(({ id, start, end }, index, motions) => {
        const inPhase = (time: number) => time >= start && (time < end || index === motions.length - 1);
        const selected: number[] = [];
        for (const [sample, time] of phaseSamples.entries())
          if (inPhase(time)) selected.push(sample);
        return {
          id, start, end,
          formationPlacementCullMs: percentiles(selected.map((sample) => formationUpdates[sample]!)),
          cpuSubmissionMs: percentiles(selected.map((sample) => submissions[sample]!)),
          gpuMs: measuredGpu(gpu.filter(({ time }) => inPhase(time)).map((
            { ms },
          ) => ms)),
          dirtyMatrixBufferBytes: selected.reduce((sum, sample) => sum + dirtyMatrices[sample]!, 0),
        };
      }),
      missedCallbacks: callbacks.filter((ms) => ms > 1.5 * (1000 / 60)).length,
    };
  } finally {
    for (const { query } of queries) context!.deleteQuery(query);
    handle!?.stop();
    for (const { drawing } of readers) drawing.dispose();
    for (const formation of formations) formation.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
  }

  function collectQueries(gl: WebGL2RenderingContext): void {
    if (timer === null) return;
    if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
      disjointQueries = true;
      for (const { query } of queries.splice(0)) gl.deleteQuery(query);
      return;
    }
    while (
      queries.length !== 0 &&
      gl.getQueryParameter(queries[0]!.query, gl.QUERY_RESULT_AVAILABLE)
    ) {
      const { query, time } = queries.shift()!;
      gpu.push({
        time,
        ms: (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6,
      });
      gl.deleteQuery(query);
    }
  }

  function measuredGpu(values: number[]) {
    return timer === null || disjointQueries || values.length === 0
      ? null
      : percentiles(values);
  }
}

function percentiles(inputs: number[]) {
  const values = [...inputs].sort((a, b) => a - b);
  const at = (fraction: number) => values[Math.ceil(values.length * fraction) -
    1];
  return { count: values.length, p50: at(0.5), p95: at(0.95), p99: at(0.99) };
}

function range(values: number[]) {
  return { min: Math.min(...values), max: Math.max(...values) };
}

Object.assign(globalThis, { playStagedCrowdBenchmark: play });
