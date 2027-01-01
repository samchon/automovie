import type * as Archetypes from "@automovie/archetypes";
import type * as Compiler from "@automovie/compiler";
import type * as Human from "@automovie/human";
import type {
  IAutoMovieHumanInput,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { declareArchetype } from "../internal/declareArchetype.ts";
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

const FRAMES = 40;
const FPS = 30;
const DURATION: number = (FRAMES - 1) / FPS;

/** Metres between neighbours, and how far each sways to one side. Neighbours never touch. */
const SPACING = 2;
const SWAY = 0.3;

const STAMPS: Readonly<Record<string, (
  source: ISource,
  observe: IMotionWorkload.ITrial["observe"],
  evidence: { declaration?: unknown; warnings: unknown[] },
) => Stamp>> = {
  /** A closed carton, one rigid part without a skeleton. */
  box: ({ archetypes, compiler: source, render }: ISource, observe, evidence): Stamp => {
    const declaration = declareArchetype(archetypes, "Box", "carton", {
      seed: 1,
      part: { width: 0.4, height: 0.3, depth: 0.3, kg: 0.6 },
    });
    evidence.declaration = declaration;
    const model = withCompiler(source, (compiler: Compiler.AutoMovieCompiler) =>
      compiler.model.product(declaration, { type: "scene" }), observe);
    if (model.warnings) evidence.warnings.push(...model.warnings);
    if (!model.success) throw new Error(JSON.stringify(model.errors));
    const template = render.AutoMovieRenderPreparedModel.prepare(model.value);
    return (): IFigure => {
      const drawing = template.instantiate();
      return { object: drawing.model.object, dispose: (): void => drawing.dispose() };
    };
  },
  /** A person of rigid parts, whose rig tells which of them may touch. */
  person: (
    { compiler: source, human, person, render }: ISource,
    observe,
    evidence,
  ): Stamp => {
    evidence.declaration = person;
    const { model, contacts } = withCompiler(source, (
      compiler: Compiler.AutoMovieCompiler,
    ) => {
      const polygon = compiler.model.product(person, { type: "polygon" });
      if (!polygon.success) throw new Error(JSON.stringify(polygon.errors));
      const rig = compiler.model.product(person, { type: "rig" });
      if (!rig.success) throw new Error(JSON.stringify(rig.errors));
      const pairs = human.AutoMovieHumanModel.polygonContacts(rig.value, polygon.value.parts.map((
        { id },
      ) => id));
      if (!pairs.success) throw new Error(JSON.stringify(pairs.errors));
      evidence.warnings.push(...(polygon.warnings ?? []), ...(rig.warnings ?? []), ...(pairs.warnings ?? []));
      return { model: polygon.value, contacts: pairs.value };
    }, observe);
    const template = render.AutoMovieRenderPreparedModel.prepare(model);
    return (): IFigure => {
      const drawing = template.instantiate();
      render.AutoMovieRenderCollisionSource.bindJointedBody(drawing.model.object, {
        parts: [...drawing.model.parts.values()],
        exclusions: contacts.exclusions.map(([a, b]): [THREE.Object3D, THREE.Object3D] => {
          const first: THREE.Object3D | undefined = drawing.model.parts.get(a);
          const second: THREE.Object3D | undefined = drawing.model.parts.get(b);
          assert.ok(first !== undefined, `Missing polygon contact part "${a}"`);
          assert.ok(second !== undefined, `Missing polygon contact part "${b}"`);
          return [first, second];
        }),
        give: contacts.give,
      });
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
      "./internal/sdkBody.ts",
    ).sdkBody("person"),
  }),
  async run(
    source: ISource,
    { input, seed, report, observe }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const { three, render } = source;
    const count: number = Number(input.count);
    const evidence: { declaration?: unknown; warnings: unknown[] } = { warnings: [] };
    const stamp: Stamp = STAMPS[input.subject!]!(source, observe, evidence);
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
        inputHash: digest([input, seed, evidence.declaration, phases, FRAMES, FPS, SPACING, SWAY]),
        outputHash: digest(findings),
        findings: evidence.warnings,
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
  exact: true,
  required: () => ["findings", "outputHash", "firstInspectMs", "inspect"],
};
