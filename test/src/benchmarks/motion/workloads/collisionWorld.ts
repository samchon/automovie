import type * as Archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";
import type * as Human from "@automovie/human";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { percentile } from "../internal/percentile.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource {
  readonly archetypes: typeof Archetypes;
  readonly compiler: typeof Compiler;
  readonly human: typeof Human;
  readonly render: typeof Render;
  readonly three: typeof THREE;
  readonly person: IAutoMovieHumanInput;
}

/** One drawing and what frees it. */
interface IFigure {
  readonly object: THREE.Object3D;
  dispose(): void;
}

/** A subject that a crowd of moving bodies is made of. */
type Stamp = () => IFigure;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/workloads/collisionWorld.ts",
  line: 1,
  column: 1,
};

const FRAMES = 40;
const FPS = 30;
const DURATION: number = (FRAMES - 1) / FPS;

/** Metres between neighbours, and how far each sways to one side. Neighbours never touch. */
const SPACING = 2;
const SWAY = 0.3;

const STAMPS: Readonly<Record<string, (source: ISource) => Stamp>> = {
  /** A closed carton, one rigid part without a skeleton. */
  box: ({ archetypes, compiler: source, render }: ISource): Stamp => {
    const model = withCompiler(source, (compiler: AutoMovieCompiler) => compiler.model.product(
      archetypes.AutoMovieArchetypeBox.create({
        id: "carton", location: LOCATION, width: 0.4, height: 0.3, depth: 0.3, mass: 0.6,
      }, 1),
      { type: "scene" },
    ));
    if (!model.success) throw new Error(JSON.stringify(model.errors));
    const template = render.AutoMovieRenderPreparedModel.prepare(model.value);
    return (): IFigure => {
      const drawing = template.instantiate();
      return { object: drawing.model.object, dispose: (): void => drawing.dispose() };
    };
  },
  /** A person of rigid parts, whose jointed body carries its own contact profile. */
  person: ({ compiler: source, human, person, render }: ISource): Stamp => {
    const { model, contacts } = withCompiler(source, (
      compiler: AutoMovieCompiler,
    ) => {
      const polygon = compiler.model.product(person, { type: "polygon" });
      if (!polygon.success) throw new Error(JSON.stringify(polygon.errors));
      const profile = compiler.model.product(person, { type: "profile" });
      if (!profile.success) throw new Error(JSON.stringify(profile.errors));
      const pairs = human.AutoMovieHumanModel.polygonContacts(profile.value, polygon.value.parts.map((
        { id },
      ) => id));
      if (!pairs.success) throw new Error(JSON.stringify(pairs.errors));
      return { model: polygon.value, contacts: pairs.value };
    });
    const template = render.AutoMovieRenderPreparedModel.prepare(model);
    return (): IFigure => {
      const drawing = template.instantiate();
      render.AutoMovieRenderCollisionSource.bindPolygonBody(drawing.model.object, drawing.model.parts, contacts);
      return { object: drawing.model.object, dispose: (): void => drawing.dispose() };
    };
  },
};

/**
 * The capture inspection of a film in which every body moves on every frame.
 *
 * The film subject inspects each placed frame in `capture` mode and names no
 * layers of its own, so the inspection keeps its collision world from frame to
 * frame. The first frame builds the world and is told apart from the rest.
 *
 * @todo Waits for the engine to publish its work (`countWork`). Then the row
 *   also holds the moved proxies and the broad phase pairs of a frame.
 */
export const collisionWorld: IMotionWorkload<ISource> = {
  name: "collision-world",
  inputs: [{ subject: Object.keys(STAMPS), count: ["10", "20"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    archetypes: read<typeof Archetypes>("@automovie/archetypes"),
    compiler: read<typeof Compiler>("@automovie/compiler"),
    human: read<typeof Human>("@automovie/human"),
    render: read<typeof Render>("@automovie/render"),
    three: read<typeof THREE>("three"),
    person: read<{ sdkBody(id: string): IAutoMovieHumanInput }>(
      "../../fixtures/e2e-template-sdk/internal/sdkBody.ts",
    ).sdkBody("person"),
  }),
  async run(
    source: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const { three, render } = source;
    const count: number = Number(input.count);
    const stamp: Stamp = STAMPS[input.subject!]!(source);
    const columns: number = Math.ceil(Math.sqrt(count));
    // Golden-ratio phases offset by the seed, so neighbours never sway together.
    const phases: number[] = Array.from({ length: count }, (
      _: unknown,
      index: number,
    ): number =>
      2 * Math.PI * (((index + 1) * 0.6180339887498949 + seed / 0x100000000) % 1));
    const film: Render.IAutoMovieRenderFilm = {
      durationSeconds: DURATION,
      fps: FPS,
      create: async (): Promise<Render.IAutoMovieRenderFilmProduction> => {
        const scene: THREE.Scene = new three.Scene();
        const camera: THREE.PerspectiveCamera = new three.PerspectiveCamera(45, 16 / 9, 0.1, 200);
        camera.position.set(0, 1.5, columns * SPACING + 4);
        camera.lookAt(0, 1, 0);
        const figures: IFigure[] = phases.map((): IFigure => stamp());
        const actors: THREE.Group[] = figures.map((
          { object }: IFigure,
          index: number,
        ): THREE.Group => {
          const actor: THREE.Group = new three.Group();
          actor.name = `actor-${index}`;
          actor.add(object);
          scene.add(actor);
          return actor;
        });
        return {
          scene,
          camera,
          seek: (seconds: number): void => {
            for (const [index, actor] of actors.entries())
              actor.position.set(
                (index % columns - (columns - 1) / 2) * SPACING +
                  SWAY * Math.sin(2 * Math.PI * seconds / DURATION + phases[index]!),
                0,
                (Math.floor(index / columns) - (columns - 1) / 2) * SPACING,
              );
            scene.updateMatrixWorld(true);
          },
          dispose: (): void => {
            for (const figure of figures) figure.dispose();
            scene.clear();
          },
        };
      },
    };
    const mounted = await render.AutoMovieRenderFilm.subject("collision-world", film).create();
    try {
      const inspect = mounted.inspectPlaced;
      assert.ok(inspect !== undefined, "The film subject does not inspect its placed scene");
      const spent: number[] = [];
      const findings: unknown[] = [];
      for (let frame: number = 0; frame < FRAMES; ++frame) {
        const seconds: number = frame / FPS;
        await mounted.seek(seconds);
        const before: number = performance.now();
        const diagnostics = inspect({
          time: { filmTime: seconds, outputFrame: frame },
          scene: mounted.scene,
          camera: mounted.camera,
          width: mounted.width,
          height: mounted.height,
          mode: "capture",
        });
        spent.push(performance.now() - before);
        findings.push(diagnostics.findings);
      }
      const [first, ...kept] = spent;
      report({
        outcome: "measured",
        inputHash: digest([input, phases, FRAMES, FPS, SPACING, SWAY]),
        outputHash: digest(findings),
        frames: FRAMES,
        firstInspectMs: first,
        inspect: {
          p50Ms: percentile(kept, 0.5), p95Ms: percentile(kept, 0.95), p99Ms: percentile(kept, 0.99),
        },
      });
    } finally {
      mounted.dispose();
    }
  },
  required: () => ["outputHash", "firstInspectMs", "inspect"],
};
