import { fluidDomainBudget } from "../internal/fluid-budget/fluidDomainBudget";
import { fluidSurfaceVertexCount } from "../internal/fluid-surface/fluidSurfaceVertexCount";

/** Size a simulated water domain without allocating a solver or a mesh. */
export namespace AutoMoviePhysicsFluid {
  /** Count active storage, work caps and the gravity-wave Courant number. */
  export const domainBudget = fluidDomainBudget;

  /** Count all corners of the rendered grid. */
  export const surfaceVertexCount = fluidSurfaceVertexCount;
}
