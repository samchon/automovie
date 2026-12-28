import type {
  IAutoMovieFluidDrops,
  IAutoMovieFluidFeatureFrame,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieLowerFluidFeature,
} from "@automovie/interface";

import type { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../fluid-solver/prepareFluidDomainReplay";
import { prepareFluidSurfaceGeometry } from "../fluid-surface/prepareFluidSurfaceGeometry";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";

/**
 * Bind one fluid feature to its domain once for repeated reads of its state,
 * surface and drops at shot seconds. A static feature is solved at step zero alone. A
 * simulated one is solved up to the step that is asked, and a surface is built for the
 * steps that are read alone, since a shot shows one step for each picture. What was read
 * is kept while all steps fit within the default history byte budget. Reads of one step
 * share its immutable state and surface.
 *
 * A grid without cells, or with lists of another size, holds no fluid at any step, and
 * neither does a clock without a step. That is the one thing for which nothing is given.
 */
export function prepareFluidFeature(
  props: Pick<IAutoMovieLowerFluidFeature.IProps, "feature" | "domain">,
  history: AutoMoviePhysicsStepHistoryOperations.IStepHistory = {},
): (time: number) => IAutoMovieFluidFeatureFrame {
  const { feature, domain } = structuredClone(props);
  const { columns, rows } = domain.grid;
  const size = columns * rows;
  const validDomain: boolean =
    Number.isSafeInteger(size) && Number.isSafeInteger(columns) && columns > 0 &&
    Number.isSafeInteger(rows) && rows > 0 && size === domain.bed.length &&
    size === domain.depth.length && size === domain.solid.length &&
    domain.depth.every((depth) => depth >= 0) &&
    Number.isSafeInteger(domain.solver.maxSteps) && domain.solver.maxSteps >= 0 &&
    domain.grid.cellX > 0 && domain.grid.cellZ > 0 &&
    domain.solver.fixedStepDuration > 0;
  if (!validDomain)
    throw new RangeError("Invalid fluid grid or step domain.");
  if (feature.domain !== domain.id)
    throw new Error(
      `fluid feature "${feature.id}" binds fluid domain "${feature.domain}", not "${domain.id}"`,
    );
  const surface: (state: IAutoMovieFluidState) => IAutoMovieFluidSurface =
    prepareFluidSurfaceGeometry(domain);
  if (feature.mode === "static") {
    const drops: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops =
      prepareFluidDrops(domain);
    // Avoid pre-baking maxSteps PDE steps for static features that only ever read step 0.
    const state: IAutoMovieFluidState = prepareFluidDomainReplay(domain, { steps: 0 })(
      0,
    );
    const baked = freezeFrame(state, surface(state), drops(state));
    return (): IAutoMovieFluidFeatureFrame => ({
      feature: feature.id,
      state: baked.state,
      surface: baked.surface,
      drops: baked.drops,
    });
  }
  const replay: (step: number) => IAutoMovieFluidState =
    prepareFluidDomainReplay(domain, history);
  const customHistory: boolean =
    history.stride !== undefined ||
    history.bytes !== undefined ||
    history.steps !== undefined;
  // Conservative per-frame bytes: state arrays plus triangulated surface mesh
  // (up to 4 vertices/cell * 8 floats + 6 indices/cell * 4 bytes + 3 flow values).
  const frameBytes: number = size * 368 + 1024;
  // Compact emitter-cell-only birth depth cache so alternating birth steps never
  // re-copy full grids or re-replay steps while staying tightly bounded in memory.
  const uniqueEmitterCells: number[] = [];
  const emitterCellSlot: Map<number, number> = new Map();
  for (let i: number = 0; i < domain.emitters.length; ++i) {
    const em = domain.emitters[i]!;
    const cell: number = em.row * columns + em.column;
    if (!emitterCellSlot.has(cell)) {
      emitterCellSlot.set(cell, uniqueEmitterCells.length);
      uniqueEmitterCells.push(cell);
    }
  }
  const emitterCount: number = uniqueEmitterCells.length;
  const maxBirthEntries: number = emitterCount > 0
    ? Math.max(16, Math.floor(STEP_HISTORY_BYTES / (16 * (emitterCount * 8 + 64))))
    : 0;
  const birthDepths: Map<number, Float64Array> = new Map();
  type IKept = Pick<IAutoMovieFluidFeatureFrame, "state" | "surface" | "drops">;
  /** The frames that were read, by their step, together with their retained byte estimate. */
  const kept: Map<number, { readonly frame: IKept; readonly bytes: number }> = new Map();
  let retainedBytes: number = 0;
  const drops: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops =
    prepareFluidDrops(domain, (cell, birthTime) => {
      const birthStep: number = fluidDomainStep(domain, birthTime);
      const cached = kept.get(birthStep);
      if (cached !== undefined) return cached.frame.state.depth[cell]!;
      const slot: number | undefined = emitterCellSlot.get(cell);
      if (slot === undefined) return replay(birthStep).depth[cell]!;
      let entry: Float64Array | undefined = birthDepths.get(birthStep);
      if (entry === undefined) {
        const depth: readonly number[] = replay(birthStep).depth;
        entry = new Float64Array(emitterCount);
        for (let k: number = 0; k < emitterCount; ++k)
          entry[k] = depth[uniqueEmitterCells[k]!]!;
        if (birthDepths.size >= maxBirthEntries) {
          const oldest: number | undefined = birthDepths.keys().next().value;
          if (oldest !== undefined) birthDepths.delete(oldest);
        }
        birthDepths.set(birthStep, entry);
      }
      return entry[slot]!;
    });
  /** The step that was asked last, and its frame. */
  let asked: number | undefined;
  let held: IKept | undefined;
  return (time: number) => {
    const step: number = fluidDomainStep(domain, time);
    let frame: IKept | undefined = step === asked ? held : kept.get(step)?.frame;
    if (!frame) {
      const state: IAutoMovieFluidState = replay(step);
      // Every step behind the last one that can be reached has the same state.
      const existing = kept.get(state.step);
      if (existing !== undefined) {
        frame = existing.frame;
      } else {
        frame = freezeFrame(state, surface(state), drops(state));
        const bytes: number = frameBytes + frame.drops.particles.length * 128;
        if (customHistory || bytes > STEP_HISTORY_BYTES) {
          kept.clear();
          retainedBytes = 0;
        } else {
          while (retainedBytes + bytes > STEP_HISTORY_BYTES && kept.size > 0) {
            const oldestKey: number | undefined = kept.keys().next().value;
            if (oldestKey === undefined) break;
            const oldestEntry = kept.get(oldestKey)!;
            kept.delete(oldestKey);
            retainedBytes -= oldestEntry.bytes;
          }
        }
        kept.set(state.step, { frame, bytes });
        retainedBytes += bytes;
      }
    }
    asked = step;
    held = frame;
    return {
      feature: feature.id,
      state: frame.state,
      surface: frame.surface,
      drops: frame.drops,
    };
  };
}

/** Freeze a solved state, its triangulated surface and its drops for immutable shared reads. */
function freezeFrame(
  state: IAutoMovieFluidState,
  fluid: IAutoMovieFluidSurface,
  drops: IAutoMovieFluidDrops,
): Pick<IAutoMovieFluidFeatureFrame, "state" | "surface" | "drops"> {
  Object.freeze(state.depth);
  Object.freeze(state.velocityX);
  Object.freeze(state.velocityZ);
  Object.freeze(fluid.flow);
  Object.freeze(fluid.mesh.positions);
  Object.freeze(fluid.mesh.normals);
  Object.freeze(fluid.mesh.uvs);
  Object.freeze(fluid.mesh.indices);
  Object.freeze(fluid.mesh);
  if (fluid.bounds !== null) {
    Object.freeze(fluid.bounds.min);
    Object.freeze(fluid.bounds.max);
    Object.freeze(fluid.bounds);
  }
  for (const particle of drops.particles) {
    Object.freeze(particle.position);
    Object.freeze(particle);
  }
  Object.freeze(drops.particles);
  return { state: Object.freeze(state), surface: Object.freeze(fluid), drops: Object.freeze(drops) };
}
