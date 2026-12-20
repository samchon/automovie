import { fluidDomainBudget } from "../internal/fluid-budget/fluidDomainBudget";
import { prepareWater } from "../internal/fluid-features/prepareWater";
import { fluidSurfaceVertexCount } from "../internal/fluid-surface/fluidSurfaceVertexCount";

/** Size a simulated water domain without allocating a solver or a mesh. */
export namespace AutoMoviePhysicsFluid {
  /** Retain a single domain replay across camera distances and arbitrary seeks. */
  export const prepare = prepareWater;

  /** Count active storage, work caps and the gravity-wave Courant number. */
  export const domainBudget = fluidDomainBudget;

  /** Count all corners of the rendered grid. */
  export const surfaceVertexCount = fluidSurfaceVertexCount;
}
