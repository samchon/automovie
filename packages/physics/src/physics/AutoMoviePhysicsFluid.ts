import type {
  IAutoMovieConstraintValidation,
  IAutoMovieFluidBudget,
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieFluidFeatureFrame,
  IAutoMovieFluidGrid,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceGeometry,
  IAutoMovieLowerFluidFeature,
  IAutoMovieSampleFluidDrops,
  IAutoMovieStagingResult,
  IAutoMovieValidateFluidDomain,
  IAutoMovieValidateFluidFeatures,
} from "@automovie/interface";

import type { AutoMoviePhysicsStepHistoryOperations } from "../operations/AutoMoviePhysicsStepHistoryOperations";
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
  export function validateFeatures(
    props: IAutoMovieValidateFluidFeatures.IProps,
  ): IAutoMovieConstraintValidation {
    return validateFluidFeatures(props);
  }

  /** Dimensionless fixed-step stability measure for this domain. */
  export function courantNumber(domain: IAutoMovieFluidDomain): number {
    return fluidCourantNumber(domain);
  }

  /** Deterministic checksum of the binary64 state and ledgers. */
  export function digest(state: IAutoMovieFluidState): string {
    return fluidStateDigest(state);
  }

  /** Tell the step of the domain clock at a shot second, however far it can be solved. */
  export function stepAt(
    domain: IAutoMovieFluidDomain,
    time: number,
  ): number {
    return fluidDomainStep(domain, time);
  }

  /** Read an absolute step without retaining a replay history. */
  export function simulate(
    domain: IAutoMovieFluidDomain,
    step: number,
  ): IAutoMovieFluidState {
    return simulateFluidDomain(domain, step);
  }

  /** Read a single shot second on the domain clock. */
  export function sample(
    domain: IAutoMovieFluidDomain,
    time: number,
  ): IAutoMovieFluidState {
    return sampleFluidDomain(domain, time);
  }

  /** Bind absolute step reads to one replay with a bounded history. */
  export function replay(
    domain: IAutoMovieFluidDomain,
    history: AutoMoviePhysicsStepHistoryOperations.IStepHistory = {},
  ): (step: number) => IAutoMovieFluidState {
    return prepareFluidDomainReplay(domain, history);
  }

  /** Sample the living drops over an already solved state. */
  export function drops(
    props: IAutoMovieSampleFluidDrops.IProps,
  ): IAutoMovieFluidDrops {
    return sampleFluidDrops(props);
  }

  /** Mesh one solved state without preparing a replay. */
  export function surface(
    props: IAutoMovieFluidSurfaceGeometry.IProps,
  ): IAutoMovieFluidSurface {
    return fluidSurfaceGeometry(props);
  }

  /** Check the domain before allocating simulation state or surface buffers. */
  export function validate(
    props: IAutoMovieValidateFluidDomain.IProps,
  ): IAutoMovieConstraintValidation {
    return validateFluidDomain(props);
  }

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
  export function prepareSurface(
    domain: IAutoMovieFluidDomain,
  ): (state: IAutoMovieFluidState) => IAutoMovieFluidSurface {
    return prepareFluidSurfaceGeometry(domain);
  }

  /** Retain a single domain replay across arbitrary seeks. */
  export function prepare(
    props: Pick<IAutoMovieLowerFluidFeature.IProps, "feature" | "domain">,
    history: AutoMoviePhysicsStepHistoryOperations.IStepHistory = {},
  ): ((time: number) => IAutoMovieFluidFeatureFrame) & {
    readonly dropsAt: ReturnType<typeof prepareDropsAt>;
  } {
    return prepareFluidFeature(props, history);
  }

  /** Count active storage, the most work and the gravity-wave Courant number. */
  export function domainBudget(
    domain: IAutoMovieFluidDomain,
  ): IAutoMovieFluidBudget {
    return fluidDomainBudget(domain);
  }

  /** Count all corners of the rendered grid. */
  export function surfaceVertexCount(grid: IAutoMovieFluidGrid): number {
    return fluidSurfaceVertexCount(grid);
  }
}
