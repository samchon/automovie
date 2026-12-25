import type {
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieLowerFluidFeature,
  IAutoMovieFluidFeatureFrame,
} from "@automovie/interface";

import type { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../fluid-solver/prepareFluidDomainReplay";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import { prepareFluidSurfaceGeometry } from "../fluid-surface/prepareFluidSurfaceGeometry";

/**
 * Bind one fluid feature to its domain once for repeated reads of its state,
 * surface and drops at shot seconds. A static feature reads step zero, and
 * reads of one step share its immutable state and surface. A read before the
 * last one replays from the nearest state the solver keeps. A second behind the last
 * step that the solver can reach gives the fluid as it stands at that step.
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
  const replay: (step: number) => IAutoMovieFluidState =
    prepareFluidDomainReplay(domain, history);
  const surface: (state: IAutoMovieFluidState) => IAutoMovieFluidSurface =
    prepareFluidSurfaceGeometry(domain);
  const drops: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops =
    prepareFluidDrops(domain);
  let held: Pick<IAutoMovieFluidFeatureFrame, "state" | "surface"> | undefined;
  /** The step that was asked last. */
  let asked: number | undefined;
  return (time: number) => {
    const step: number =
      feature.mode === "static" ? 0 : fluidDomainStep(domain, time);
    const state: IAutoMovieFluidState | undefined = held && step === asked ? held.state : replay(step);
    asked = step;
    // Every step behind the last one that can be reached has the same state.
    if (held === undefined || held.state.step !== state.step) {
      const fluid: IAutoMovieFluidSurface = surface(state);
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
      held = { state: Object.freeze(state), surface: Object.freeze(fluid) };
    }
    return {
      feature: feature.id,
      state: held.state,
      surface: held.surface,
      drops: drops(held.state),
    };
  };
}
