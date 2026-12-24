import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieFormationMotion,
  IAutoMovieModel,
} from "@automovie/interface";
import type { AutoMovieRenderPopulation } from "../../../index";

import { createModel } from "../engine/createModel";

/**
 * A rigid box in a compact population, under two cues of unlike motions when
 * `cyclic`.
 */
export function createFormationShadowInputs(
  count: number = 2,
  cyclic: boolean = true,
): Parameters<typeof AutoMovieRenderPopulation.buildPopulation>[0] {
  const population: ReturnType<
    typeof AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation
  > = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    population: {
      id: "shadow-unit",
      model: "box",
      count: Math.max(1, count),
      layout: {
        kind: "grid",
        rows: 1,
        columns: Math.max(1, count),
        spacing: { x: 0.01, z: 1 },
      },
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      seed: 7,
    },
    projectionRadii: new Map([["box", 3]]),
  });
  if (count === 0) {
    population.count = 0;
    population.anonymousCount = 0;
    population.chunks = [];
  }
  const model: IAutoMovieModel = createModel({
    rig: {
      type: "rig", id: "box-rig", location: { file: "rigs.ts", line: 1, column: 1 },
      links: [{ id: "hips", mass: null, solids: [] }],
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  model.parts[0]!.attachedBone = "hips";
  model.parts[0]!.name = "first-box";
  model.parts.push({
    ...model.parts[0]!,
    id: "second-box",
    name: "second-box",
  });
  model.materials.push({ ...model.materials[0]!, id: "second-palette" });
  model.parts.push({
    ...model.parts[0]!,
    id: "third-box",
    name: "third-box",
    material: "second-palette",
  });
  const still: IAutoMovieFormationMotion["from"] = {
    translation: { x: 0, y: 0, z: 0 },
    facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
  };
  const motions: IAutoMovieFormationMotion[] = cyclic
    ? [
        {
          id: "bob-cue",
          formation: population.id,
          motion: "bob",
          start: 0,
          end: 1,
          from: still,
          to: still,
          easing: "linear",
        },
        {
          id: "high-cue",
          formation: population.id,
          motion: "high",
          start: 1,
          end: 3,
          from: still,
          to: still,
          easing: "linear",
        },
      ]
    : [];
  return {
    population,
    models: new Map([[population.lod[0]!.runtimeModel, model]]),
    motions,
  };
}
