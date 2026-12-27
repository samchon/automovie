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
  if (!(Number.isSafeInteger(size) && Number.isSafeInteger(columns) && columns > 0 &&
      Number.isSafeInteger(rows) && rows > 0 && size === domain.bed.length &&
      size === domain.depth.length && size === domain.solid.length &&
      domain.depth.every((depth) => Number.isFinite(depth) && depth >= 0) &&
      domain.bed.every(Number.isFinite) &&
      Number.isSafeInteger(domain.solver.maxSteps) && domain.solver.maxSteps >= 0 &&
      [domain.grid.cellX, domain.grid.cellZ, domain.solver.fixedStepDuration]
        .every((x) => Number.isFinite(x) && x > 0)))
    throw new RangeError("Invalid fluid grid or step domain.");
  if (feature.domain !== domain.id)
    throw new Error(
      `fluid feature "${feature.id}" binds fluid domain "${feature.domain}", not "${domain.id}"`,
    );
  const surface: (state: IAutoMovieFluidState) => IAutoMovieFluidSurface =
    prepareFluidSurfaceGeometry(domain);
  const drops: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops =
    prepareFluidDrops(domain);
  if (feature.mode === "static") {
    // Avoid pre-baking maxSteps PDE steps for static features that only ever read step 0.
    const state: IAutoMovieFluidState = prepareFluidDomainReplay(domain, { steps: 0 })(
      0,
    );
    const baked = freezeFrame(state, surface(state));
    return (): IAutoMovieFluidFeatureFrame => ({
      feature: feature.id,
      state: baked.state,
      surface: baked.surface,
      drops: drops(baked.state),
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
  const keepsAll: boolean = !customHistory &&
    (domain.solver.maxSteps +
    1) * frameBytes <= STEP_HISTORY_BYTES;
  type IKept = Pick<IAutoMovieFluidFeatureFrame, "state" | "surface">;
  /** The frames that were read, by their step. Alone the last one where not all fit. */
  const kept: Map<number, IKept> = new Map();
  /** The step that was asked last, and its frame. */
  let asked: number | undefined;
  let held: IKept | undefined;
  return (time: number) => {
    const step: number = fluidDomainStep(domain, time);
    let frame: IKept | undefined = step === asked ? held : kept.get(step);
    if (!frame) {
      const state: IAutoMovieFluidState = replay(step);
      // Every step behind the last one that can be reached has the same state.
      frame = kept.get(state.step) ?? freezeFrame(state, surface(state));
      if (!keepsAll) kept.clear();
      kept.set(state.step, frame);
    }
    asked = step;
    held = frame;
    return {
      feature: feature.id,
      state: frame.state,
      surface: frame.surface,
      drops: drops(frame.state),
    };
  };
}

/** Freeze a solved state and its triangulated surface for immutable shared reads. */
function freezeFrame(
  state: IAutoMovieFluidState,
  fluid: IAutoMovieFluidSurface,
): Pick<IAutoMovieFluidFeatureFrame, "state" | "surface"> {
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
  return { state: Object.freeze(state), surface: Object.freeze(fluid) };
}
