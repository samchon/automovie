import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { fluidDomainBudget } from "../internal/fluid-budget/fluidDomainBudget";
import { fluidCourantNumber } from "../internal/fluid-courant/fluidCourantNumber";
import { fluidStateDigest } from "../internal/fluid-digest/fluidStateDigest";
import { prepareWater } from "../internal/fluid-features/prepareWater";
import { validateWaterFeatures } from "../internal/fluid-features/validateWaterFeatures";
import { fluidDomainStep } from "../internal/fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../internal/fluid-solver/prepareFluidDomainReplay";
import { sampleFluidDomain } from "../internal/fluid-solver/sampleFluidDomain";
import { simulateFluidDomain } from "../internal/fluid-solver/simulateFluidDomain";
import { prepareFluidSpray } from "../internal/fluid-spray/prepareFluidSpray";
import { sampleFluidSpray } from "../internal/fluid-spray/sampleFluidSpray";
import { fluidSurfaceGeometry } from "../internal/fluid-surface/fluidSurfaceGeometry";
import { fluidSurfaceVertexCount } from "../internal/fluid-surface/fluidSurfaceVertexCount";
import { prepareFluidSurfaceGeometry } from "../internal/fluid-surface/prepareFluidSurfaceGeometry";
import { validateFluidDomain } from "../internal/fluid-validation/validateFluidDomain";

/** Admit, prepare and sample shallow-water domains. */
export namespace AutoMoviePhysicsFluid {
  /** Validate bindings, rim boundaries and each basin's sampled bed. */
  export const validateFeatures = validateWaterFeatures;

  /** Dimensionless fixed-step stability measure for this domain. */
  export const courantNumber = fluidCourantNumber;

  /** Deterministic checksum of the binary64 state and ledgers. */
  export const digest = fluidStateDigest;

  /** Read an absolute step without retaining a replay history. */
  export const simulate = simulateFluidDomain;

  /** Read a single shot second on the domain clock. */
  export const sample = sampleFluidDomain;

  /** Bind absolute step reads to one replay with a bounded history. */
  export const replay = prepareFluidDomainReplay;

  /** Sample the living drops over an already solved state. */
  export const spray = sampleFluidSpray;

  /** Mesh one solved state without preparing a replay. */
  export const surface = fluidSurfaceGeometry;

  /** Check the domain before allocating simulation state or surface buffers. */
  export const validate = validateFluidDomain;

  /** Read the resting state of an admitted domain without retaining history. */
  export function initial(domain: IAutoMovieFluidDomain): IAutoMovieFluidState {
    return simulateFluidDomain(domain, 0);
  }

  /** Bind emitters to the admitted domain without preparing a display mesh. */
  export function prepareSpray(domain: IAutoMovieFluidDomain) {
    const replay = prepareFluidDomainReplay(domain);
    const sample = prepareFluidSpray(domain);
    return (elapsed: number) => {
      const step = fluidDomainStep(domain, elapsed);
      return elapsed >= 0 && step <= domain.solver.maxSteps
        ? sample(replay(step))
        : null;
    };
  }

  /** Bind the grid once for surface samples with different depths. */
  export const prepareSurface = prepareFluidSurfaceGeometry;

  /** Retain a single domain replay across arbitrary seeks. */
  export const prepare = prepareWater;

  /** Count active storage, the most work and the gravity-wave Courant number. */
  export const domainBudget = fluidDomainBudget;

  /** Count all corners of the rendered grid. */
  export const surfaceVertexCount = fluidSurfaceVertexCount;
}
