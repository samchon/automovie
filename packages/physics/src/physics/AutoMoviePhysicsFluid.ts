import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { fluidDomainBudget } from "../internal/fluid-budget/fluidDomainBudget";
import { fluidCourantNumber } from "../internal/fluid-courant/fluidCourantNumber";
import { fluidStateDigest } from "../internal/fluid-digest/fluidStateDigest";
import { sampleFluidDrops } from "../internal/fluid-drops/sampleFluidDrops";
import { prepareDropsAt } from "../internal/fluid-features/prepareDropsAt";
import { prepareFluidFeature } from "../internal/fluid-features/prepareFluidFeature";
import { validateFluidFeatures } from "../internal/fluid-features/validateFluidFeatures";
import { fluidDomainStep } from "../internal/fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../internal/fluid-solver/prepareFluidDomainReplay";
import { sampleFluidDomain } from "../internal/fluid-solver/sampleFluidDomain";
import { simulateFluidDomain } from "../internal/fluid-solver/simulateFluidDomain";
import { fluidSurfaceGeometry } from "../internal/fluid-surface/fluidSurfaceGeometry";
import { fluidSurfaceVertexCount } from "../internal/fluid-surface/fluidSurfaceVertexCount";
import { prepareFluidSurfaceGeometry } from "../internal/fluid-surface/prepareFluidSurfaceGeometry";
import { validateFluidDomain } from "../internal/fluid-validation/validateFluidDomain";

/** Admit, prepare and sample shallow-water domains. */
export namespace AutoMoviePhysicsFluid {
  /** Validate bindings, rim boundaries and each basin's sampled bed. */
  export const validateFeatures = validateFluidFeatures;

  /** Dimensionless fixed-step stability measure for this domain. */
  export const courantNumber = fluidCourantNumber;

  /** Deterministic checksum of the binary64 state and ledgers. */
  export const digest = fluidStateDigest;

  /** Tell the step of the domain clock at a shot second, however far it can be solved. */
  export const stepAt = fluidDomainStep;

  /** Read an absolute step without retaining a replay history. */
  export const simulate = simulateFluidDomain;

  /** Read a single shot second on the domain clock. */
  export const sample = sampleFluidDomain;

  /** Bind absolute step reads to one replay with a bounded history. */
  export const replay = prepareFluidDomainReplay;

  /** Sample the living drops over an already solved state. */
  export const drops = sampleFluidDrops;

  /** Mesh one solved state without preparing a replay. */
  export const surface = fluidSurfaceGeometry;

  /** Check the domain before allocating simulation state or surface buffers. */
  export const validate = validateFluidDomain;

  /** Read the resting state of an admitted domain without retaining history. */
  export function initial(domain: IAutoMovieFluidDomain): IAutoMovieFluidState {
    return simulateFluidDomain(domain, 0);
  }

  /**
   * Bind emitters to the admitted domain without preparing a display mesh.
   * Pass an already prepared feature to use its domain snapshot, emitter
   * history and simulated steps for both frame and particle reads.
   *
   * @returns The drops by second of the domain clock. Before the begin and behind the last step that can
   *   be solved they stand as at that step, and a finding of the kind `range` tells the second.
   */
  export function prepareDrops(
    domain: IAutoMovieFluidDomain | ReturnType<typeof prepareFluidFeature>,
  ): (
    elapsed: number,
  ) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops> {
    return typeof domain === "function" ? domain.dropsAt : prepareDropsAt(domain);
  }

  /** Bind the grid once for surface samples with different depths. */
  export const prepareSurface = prepareFluidSurfaceGeometry;

  /** Retain a single domain replay across arbitrary seeks. */
  export const prepare = prepareFluidFeature;

  /** Count active storage, the most work and the gravity-wave Courant number. */
  export const domainBudget = fluidDomainBudget;

  /** Count all corners of the rendered grid. */
  export const surfaceVertexCount = fluidSurfaceVertexCount;
}
