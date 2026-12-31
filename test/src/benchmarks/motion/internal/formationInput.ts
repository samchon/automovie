import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
  IAutoMoviePopulationDesign,
} from "@automovie/interface";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { declareArchetype } from "./declareArchetype.ts";
import { withCompiler } from "./withCompiler.ts";

/** Cartons compiled in one session for placement and host-side matrix delivery. */
export function formationInput(
  source: {
    readonly archetypes: object;
    readonly compiler: { readonly AutoMovieCompiler: typeof AutoMovieCompiler };
  },
  count: number,
  variant: string,
  seed: number,
  observe?: IMotionWorkload.ITrial["observe"],
) {
  const distinct = variant === "distinct";
  const origin = { x: 0, y: 0, z: 0 };
  const columns = Math.min(20, count);
  const models = new Map<string, IAutoMovieModel>();
  const findings: unknown[] = [];
  withCompiler(source.compiler, (compiler) => {
    for (let i = 0; i < (distinct ? count : 1); ++i) {
      const id: string = i ? "crowd-proxy-" + i : "crowd-proxy";
      const width: number = 0.4 + 0.1 * i / count;
      const declaration = declareArchetype(source.archetypes, "Box", id, {
        create: { id, width, height: 0.3, depth: 0.3, mass: 0.6 },
        seed,
        part: { width, height: 0.3, depth: 0.3, kg: 0.6 },
      });
      const result = compiler.model.product(declaration, { type: "scene" });
      if (!result.success) throw new Error(JSON.stringify(result.errors));
      findings.push(...result.warnings ?? []);
      models.set(result.value.id, result.value);
    }
  }, observe);
  const ids = [...models.keys()];
  const design: IAutoMoviePopulationDesign = {
    id: "crowd",
    model: ids[0]!,
    count,
    layout: { kind: "grid", columns, rows: Math.ceil(count / columns), spacing: { x: 1, z: 1 } },
    anchor: origin, facingDeg: 0, seed,
  };
  if (distinct) {
    design.prototypes = ids.slice(1).map((model) => ({ id: model, model, weight: 1 }));
    design.layout = {
      kind: "explicit",
      transforms: ids.map((id, i) => ({
        id, prototype: i ? id : "default",
        translation: { x: i % columns - (columns - 1) / 2, y: 0, z: Math.floor(i / columns) },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      })),
    };
  }
  const before = { present: true, offset: origin, facingOffsetDeg: 0 };
  const slotMotions: IAutoMovieFormationSlotMotion[] = [{
    id: "step-aside",
    formation: design.id,
    slots: [Math.floor(count / 2)],
    start: 0, end: 1,
    from: before,
    to: {
      ...before,
      offset: { x: 1, y: 0, z: 0 },
      ...(variant !== "step" && { tilt: { x: 0, y: 0, z: 1, w: 0 } }),
    },
    easing: "linear",
  }];
  return { models, design, slotMotions, findings };
}
