import type * as Archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";
import type * as Geometry from "@automovie/geometry";
import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { isInstancedMesh } from "../internal/isInstancedMesh.ts";
import { measure } from "../internal/measure.ts";
import { measureFrames } from "../internal/measureFrames.ts";
import { playbackTimes } from "../internal/playbackTimes.ts";
import { verifySeekOrder } from "../internal/verifySeekOrder.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource {
  readonly archetypes: typeof Archetypes;
  readonly compiler: typeof Compiler;
  readonly geometry: typeof Geometry;
  readonly render: typeof Render;
  readonly three: typeof THREE;
}

const FPS = 60;
const DURATION = 3;

/** One instanced formation of a rigid model, in which one member steps aside. */
export const formations: IMotionWorkload<ISource> = {
  name: "formations",
  inputs: [{ count: ["12", "100", "300"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    compiler: read<typeof Compiler>("@automovie/compiler"),
    geometry: read<typeof Geometry>("@automovie/geometry"),
    render: read<typeof Render>("@automovie/render"),
    three: read<typeof THREE>("three"),
  }),
  async run(
    source: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const count: number = Number(input.count);
    const model: IAutoMovieModel = createProxy(source, seed);
    const origin = { x: 0, y: 0, z: 0 };
    const files: number = Math.min(20, count);
    const design: IAutoMovieFormationDesign = {
      id: "crowd",
      model: model.id,
      count,
      layout: { kind: "line", files, ranks: Math.ceil(count / files), spacing: { lateral: 1, depth: 1 } },
      anchor: origin,
      facingDeg: 0,
      seed,
      capabilities: [],
      heroOverrides: [],
    };
    const before = { present: true, offset: origin, facingOffsetDeg: 0 };
    const slotMotions: IAutoMovieFormationSlotMotion[] = [{
      id: "step-aside",
      formation: design.id,
      slots: [Math.floor(count / 2)],
      start: 0,
      end: 1,
      from: before,
      to: { ...before, offset: { x: 1, y: 0, z: 0 } },
      easing: "linear",
    }];
    const compile = measure(() =>
      source.geometry.AutoMovieGeometryPopulationRuntime.materializeCompiledFormation({
        formation: design, models: new Map([[model.id, model]]),
      }));
    const build = measure(() => source.render.AutoMovieRenderFormation.buildInstancedFormation({
      formation: compile.value,
      slotMotions,
      models: new Map(compile.value.lod.map(({ runtimeModel }) => [runtimeModel, model])),
    }));
    const runtime = build.value;
    const camera: THREE.PerspectiveCamera = new source.three.PerspectiveCamera(50, 16 / 9, 0.1, 200);
    camera.position.set(0, 30, 50);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const update = (time: number): void => runtime.update(camera, 1080, time);
    try {
      const meshes: THREE.InstancedMesh[] = runtime.object.children.filter(isInstancedMesh);
      assert.ok(meshes.length > 0, "The formation has no instance batch");
      const sample: measureFrames.IFrameTiming = measureFrames(update, playbackTimes(DURATION, FPS));
      const verify = measure(() => verifySeekOrder(
        (time: number): string => {
          update(time);
          const { visible, culled, removed } = runtime.stats;
          assert.equal(visible.near + visible.far + culled + removed, count);
          return digest([
            runtime.stats,
            meshes.map(({ name, visible: shown, instanceMatrix }) => [name, shown, digest(instanceMatrix.array)]),
          ]);
        },
        DURATION,
        slotMotions.map(({ end }) => end),
        seed,
      ));
      const versions = (): number =>
        meshes.reduce((sum: number, mesh: THREE.InstancedMesh): number => sum + mesh.instanceMatrix.version, 0);
      update(2);
      const held: number = versions();
      update(2.25);
      report({
        outcome: "measured",
        inputHash: digest([model, design, slotMotions]),
        outputHash: verify.value,
        fps: FPS,
        duration: DURATION,
        drawCalls: meshes.length,
        compile: compile.timing,
        build: build.timing,
        sample,
        verify: verify.timing,
        /** Matrix uploads while nobody moves. */
        heldMatrixUploads: versions() - held,
      });
    } finally {
      runtime.dispose();
    }
  },
  required: () => ["outputHash", "compile", "build", "sample", "verify", "drawCalls"],
};

/** The rigid model that every member shows. */
function createProxy(
  { archetypes, compiler: source }: ISource,
  seed: number,
): IAutoMovieModel {
  const box: IAutoMovieModelDeclaration = archetypes.AutoMovieArchetypeBox.create(
    {
      id: "crowd-proxy",
      location: {
        file: "test/src/benchmarks/motion/workloads/formations.ts",
        line: 1,
        column: 1,
      },
      width: 0.4,
      height: 0.3,
      depth: 0.3,
      mass: 0.6,
    },
    seed,
  );
  const result = withCompiler(source, (compiler: AutoMovieCompiler) =>
    compiler.model.product(box, { type: "scene" }),
  );
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.value;
}
