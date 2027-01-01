import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type * as Geometry from "@automovie/geometry";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";
import type * as THREE from "three";
import type * as Attributes from "three/src/renderers/webgl/WebGLAttributes.js";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { ITiming } from "../internal/ITiming.ts";
import { compareFormationWork } from "../internal/compareFormationWork.ts";
import { digest } from "../internal/digest.ts";
import { formationBindings } from "../internal/formationBindings.ts";
import { formationDeformation } from "../internal/formationDeformation.ts";
import { formationDelivery } from "../internal/formationDelivery.ts";
import { formationInput } from "../internal/formationInput.ts";
import { isInstancedMesh } from "../internal/isInstancedMesh.ts";
import { measure } from "../internal/measure.ts";
import { measureFrames } from "../internal/measureFrames.ts";
import { playbackTimes } from "../internal/playbackTimes.ts";
import { verifySeekOrder } from "../internal/verifySeekOrder.ts";

interface ISource {
  readonly archetypes: typeof Archetypes;
  readonly compiler: typeof Compiler;
  readonly geometry: typeof Geometry;
  readonly render: typeof Render;
  readonly three: typeof THREE;
  readonly attributes: typeof Attributes;
}

const FPS = 60;
const DURATION = 3;

/** One instanced population of a rigid model, in which one member steps aside. */
export const formations: IMotionWorkload<ISource> = {
  name: "formations",
  exact: true,
  comparesRowsOnly: true,
  comparesByEquality: true,
  compare: compareFormationWork,
  inputs: [{ count: ["1", "12", "100", "300"], variant: ["step", "turn", "distinct"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    compiler: read<typeof Compiler>("@automovie/compiler"),
    geometry: read<typeof Geometry>("@automovie/geometry"),
    render: read<typeof Render>("@automovie/render"),
    three: read<typeof THREE>("three"),
    attributes: read<typeof Attributes>("three/src/renderers/webgl/WebGLAttributes.js"),
  }),
  async run(
    source: ISource,
    { input, seed, report, observe, workSinceLast }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const count: number = Number(input.count);
    const work: Record<string, number> | undefined = workSinceLast && {};
    const record = (phase: string): void => {
      if (!workSinceLast || !work) return;
      for (const [key, amount] of Object.entries(workSinceLast())) {
        work[key] = (work[key] ?? 0) + amount;
        if (key.startsWith("formation."))
          work["formation." + phase + "." + key.slice("formation.".length)] = amount;
      }
    };
    const variant = input.variant!;
    assert(["step", "turn", "distinct"].includes(variant));
    const preparation = measure(() => formationInput(source, count, variant, seed, observe));
    const { models, design, slotMotions, findings } = preparation.value;
    const compile = measure(() =>
      source.geometry.AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: design, models,
      }));
    const prepare = (population: typeof compile.value, input: typeof preparation.value) =>
      source.render.AutoMovieRenderPopulation.preparePopulation({
        population,
        slotMotions: input.slotMotions,
        models: new Map(population.prototypes.flatMap(({ lod }) =>
          lod.map(({ runtimeModel, model }) => [runtimeModel, input.models.get(model)!] as const))),
      });
    const build = measure(() => prepare(compile.value, preparation.value));
    const runtime = build.value.value;
    const camera = new source.three.PerspectiveCamera(50, 16 / 9, 0.1, 200);
    camera.position.set(0, 30, 50);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const update = (time: number): void => runtime.update(camera, 1080, time);
    const times = playbackTimes(DURATION, FPS);
    const expected = new Map<number, string>();
    function witness(
      object: typeof runtime,
      meshes: readonly THREE.InstancedMesh[],
      host: ReturnType<typeof formationDelivery>,
    ): string {
      return digest([
        object.stats, host.snapshot(),
        meshes.map((mesh) => [mesh.name, mesh.visible, mesh.userData.automovieSlots,
          mesh.userData.automoviePrototype, mesh.matrixWorld.elements]),
      ]);
    }
    function play() {
      if (!build.value.success) throw new Error(JSON.stringify(build.value.errors));
      findings.push(...build.value.warnings ?? []);
      const meshes = runtime.object.children.filter(isInstancedMesh);
      assert.ok(meshes.length > 0, "The population has no instance batch");
      const matrices = [...new Set(meshes.map((mesh) => mesh.instanceMatrix))];
      const versions = () => matrices.reduce((sum, attribute) => sum + attribute.version, 0);
      const index = new Map(matrices.map((attribute, i) => [attribute, i]));
      const edited = meshes.filter((mesh) =>
        mesh.userData.automovieSlots.includes(slotMotions[0]!.slots[0]!));
      assert.equal(new Set(edited.map((mesh) => mesh.instanceMatrix)).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.userData.automoviePrototype)).size,
        variant === "distinct" ? count : 1);
      const first = measure(() => update(times[0]!));
      const sample = measureFrames(update, times, 12, 1000 / FPS);
      const replay = formationDelivery(source.attributes.WebGLAttributes, meshes);
      const verify = measure(() => verifySeekOrder(
        (time: number): string => {
          update(time);
          replay.submit();
          const state = witness(runtime, meshes, replay);
          expected.set(time, state);
          const { visible, culled, removed } = runtime.stats;
          assert.equal(
            Object.values(visible).reduce((sum, shown) => sum + shown, culled + removed),
            count,
          );
          return digest([
            runtime.stats,
            state,
            meshes.map(({ name, visible: shown, instanceMatrix, userData }) =>
              [name, shown, userData.automoviePrototype, userData.automovieSlots, index.get(instanceMatrix)]),
            matrices.map(({ array }) => digest(array)),
          ]);
        },
        DURATION,
        [0.5, ...slotMotions.map(({ end }) => end)],
        seed,
      ));
      update(2);
      const held = versions();
      update(2.25);
      const heldVersions = versions() - held;
      update(0.5);
      const before = versions();
      const repeat = measureFrames(update, times.map(() => 0.5), 0, 1000 / FPS);
      const repeatVersions = versions() - before;
      update(0.75);
      const editVersions = versions() - before - repeatVersions;
      assert.equal(editVersions, 1);
      assert.equal(heldVersions, 0);
      return {
        placementStats: replay.stats,
        inputHash: digest([[...models], design, slotMotions, times, camera.matrixWorld.elements,
          camera.projectionMatrix.elements, 1080]),
        outputHash: verify.value,
        ...formationBindings(meshes),
        findings,
        fps: FPS, duration: DURATION,
        backend: "CPU placement and host copies", width: 1920, height: 1080,
        batches: meshes.length, matrixBuffers: matrices.length, editedTiers: edited.length,
        // Group submissions requested from a colour pass, without a GPU.
        drawCalls: meshes.reduce((sum, mesh) =>
          sum + (mesh.visible ? mesh.geometry.groups.length : 0), 0),
        matrixBytes: matrices.reduce((sum, matrix) => sum + matrix.array.byteLength, 0),
        preparation: preparation.timing, compile: compile.timing, build: build.timing,
        first: first.timing, sample, repeat, verify: verify.timing,
        heldVersions, repeatVersions, editVersions,
      };
    }
    let result: ReturnType<typeof play>;
    let release: ITiming;
    try {
      result = play();
    } finally {
      release = measure(() => runtime.dispose()).timing;
    }
    record("placement");
    const { placementStats, ...placement } = result;
    const placementMatrixCopies = placementStats();
    assert.equal(placementMatrixCopies.retained, 0);
    assert.equal(placementMatrixCopies.buffers, 0);
    // Start a fresh compiler session. Account for the independent
    // observations between stages separately from the delivered work.
    const observation = { wallMs: 0, cpuMs: 0 };
    const deliveredStates: string[] = [];
    const complete = measure(() => {
      const request = formationInput(source, count, variant, seed, observe);
      const population = source.geometry.AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: request.design, models: request.models,
      });
      const delivery = measure(() => {
        const built = prepare(population, request);
        const object = built.value;
        try {
          if (!built.success) throw new Error(JSON.stringify(built.errors));
          const meshes = object.object.children.filter(isInstancedMesh);
          const host = formationDelivery(source.attributes.WebGLAttributes, meshes);
          const capture = (time: number): void => {
            const { timing } = measure(() => {
              const state = witness(object, meshes, host);
              assert.equal(state, expected.get(time), "Delivered matrix or draw state at " + time);
              assert.deepEqual(formationBindings(meshes).bindingsHash, result.bindingsHash);
              deliveredStates.push(state);
            });
            observation.wallMs += timing.wallMs;
            observation.cpuMs += timing.cpuMs;
          };
          const place = (time: number): void => {
            object.update(camera, 1080, time);
            host.submit();
            if (work) {
              // Counted trials supply no timings. Check every destination,
              // including intermediate playback and unchanged neighbours.
              host.snapshot();
              const columns = Math.min(count, 20);
              for (const mesh of meshes) {
                if (!mesh.visible) continue;
                const slots: number[] = mesh.userData.automovieSlots;
                for (const [index, slot] of slots.entries()) {
                  const x = slot % columns - (columns - 1) / 2;
                  const offset = slot === Math.floor(count / 2) ? Math.min(time, 1) : 0;
                  assert.equal(mesh.instanceMatrix.array[16 * index + 12], Math.fround(x + offset));
                }
              }
            }
          };
          request.findings.push(...built.warnings ?? []);
          const first = measure(() => place(0.5));
          const initial = host.stats();
          capture(0.5);
          record("start");
          const repeated = measureFrames(place, times.map(() => 0.5), 0, 1000 / FPS);
          const held = host.stats();
          capture(0.5);
          record("repeat");
          const edit = measure(() => place(0.75));
          const changed = host.stats();
          capture(0.75);
          record("edit");
          assert.equal(changed.bytes - held.bytes, 16 * Float32Array.BYTES_PER_ELEMENT);
          const sample = measureFrames(place, times, 0, 1000 / FPS);
          const last = host.stats();
          capture(DURATION);
          record("playback");
          return { host, deliveredFirst: first.timing, deliveredEdit: edit.timing,
            deliveredRepeat: repeated, deliveredSample: sample,
            initialBytes: initial.bytes, initialCalls: initial.calls, repeatedBytes: held.bytes - initial.bytes,
            editedBytes: changed.bytes - held.bytes, playbackBytes: last.bytes - changed.bytes,
            repeatedCalls: held.calls - initial.calls, editedCalls: changed.calls - held.calls,
            playbackCalls: last.calls - changed.calls };
        } finally {
          object.dispose();
        }
      });
      return { delivery, findings: request.findings };
    });
    assert.deepEqual(complete.value.findings, result.findings);
    const { delivery } = complete.value;
    const { host, ...delivered } = delivery.value;
    const memory = host.stats();
    const net = (timing: typeof observation) => ({
      wallMs: timing.wallMs - observation.wallMs,
      cpuMs: timing.cpuMs - observation.cpuMs,
    });
    assert.equal(memory.retained, 0);
    assert.equal(memory.buffers, 0);
    record("release");
    const controls = variant === "turn"
      ? formationDeformation(source, camera, times, FPS, count)
      : undefined;
    record("controls");
    report({ outcome: "measured", ...placement, ...(work && { work }), release, ...delivered,
      placementMatrixCopies, observation, completeObserved: complete.timing,
      complete: net(complete.timing), delivery: net(delivery.timing), hostMatrixCopies: memory,
      expectedDeliveryHash: digest([0.5, 0.5, 0.75, DURATION].map((time) => expected.get(time))),
      deliveryHash: digest(deliveredStates), ...controls });
  },
  required: ({ input }) => [
    ...(input.variant === "turn" ? [
      "deformationInputHash", "deformationOutputHash", "posePreparation", "poseBuild",
      "unchangedPose", "joint", "morph", "material", "particleBuild", "particles", "poseRelease",
    ] : []),
    "outputHash", "bindingsHash", "materials", "images", "preparation", "compile", "build", "first", "sample",
    "repeat", "verify", "release", "batches", "drawCalls", "matrixBytes",
    "complete", "delivery", "hostMatrixCopies", "deliveredFirst", "deliveredEdit", "deliveredRepeat",
    "deliveredSample", "initialBytes", "initialCalls", "repeatedBytes", "editedBytes",
    "placementMatrixCopies", "observation", "completeObserved", "expectedDeliveryHash", "deliveryHash",
    "matrixBuffers", "editedTiers", "repeatedCalls", "editedCalls", "playbackCalls", "playbackBytes",
    "heldVersions", "repeatVersions", "editVersions",
  ],
};
