import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";

import { prepareFluidDomainReplay } from "../internal/fluid-solver/prepareFluidDomainReplay";
import { prepareFluidSurfaceGeometry } from "../internal/fluid-surface/prepareFluidSurfaceGeometry";
import { validateFluidDomain } from "../internal/fluid-validation/validateFluidDomain";
import { fluidDomainBudget } from "../internal/fluid-budget/fluidDomainBudget";
import { prepareWater } from "../internal/fluid-features/prepareWater";
import { fluidSurfaceVertexCount } from "../internal/fluid-surface/fluidSurfaceVertexCount";

/** Admit, prepare and sample shallow-water domains. */
export namespace AutoMoviePhysicsFluid {
  /** Check the domain before allocating simulation state or surface buffers. */
  export const validate = validateFluidDomain;

  /** Read the resting state of an admitted domain without retaining history. */
  export function initial(domain: IAutoMovieFluidDomain): IAutoMovieFluidState {
    return prepareFluidDomainReplay(domain, { bytes: 0 })(0);
  }

  /** Bind the grid once for surface samples with different depths. */
  export const prepareSurface = prepareFluidSurfaceGeometry;

  /** Retain a single domain replay across camera distances and arbitrary seeks. */
  export const prepare = prepareWater;

  /** Count active storage, work caps and the gravity-wave Courant number. */
  export const domainBudget = fluidDomainBudget;

  /** Count all corners of the rendered grid. */
  export const surfaceVertexCount = fluidSurfaceVertexCount;
}
