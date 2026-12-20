import type {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type {
  AutoMoviePhysicsSoftBody,
} from "../../soft/AutoMoviePhysicsSoftBody";
import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { softBodyParticleCount } from "../soft-body-lattice/softBodyParticleCount";
import type { ISoftBodyCheckpoint } from "../soft-body-solver/ISoftBodyCheckpoint";
import type {
  ISoftBodyIntegrator,
} from "../soft-body-solver/ISoftBodyIntegrator";
import { SOFT_BODY_PARTICLE_BYTES } from "../soft-body-solver/SOFT_BODY_PARTICLE_BYTES";
import {
  prepareSoftBodyIntegrator,
} from "../soft-body-solver/prepareSoftBodyIntegrator";
import type {
  IIndexedSoftClothTopology,
} from "../soft-body-topology/IIndexedSoftClothTopology";
import {
  prepareSoftBodyBoundaryValidation,
} from "../soft-body-validation/prepareSoftBodyBoundaryValidation";
import {
  validateSoftBodyStep,
} from "../soft-body-validation/validateSoftBodyStep";
import type { IStepHistory } from "../step-history/IStepHistory";
import type { IStepStore } from "../step-history/IStepStore";
import { prepareStepStore } from "../step-history/prepareStepStore";

/**
 * Prepare boundary-driven integrations of one domain.
 *
 * Each run admits every sample before it advances and keeps the states its
 * history declares; none by default, for a run that only goes forward. A step
 * that fails part-way leaves the run refusing every later call with the same
 * reason.
 */
export function prepareSoftBodyBoundaryIntegration(
  domain: ISoftBodyDomainOrCloth,
  state: string | null,
  externalCapsules: readonly string[],
  history: IStepHistory = { bytes: 0 },
  topology?: IIndexedSoftClothTopology,
): ReturnType<typeof AutoMoviePhysicsSoftBody.prepareStepSoftBodyWithBoundaries> {
  const authored: ReadonlySet<number> = new Set(
    domain.anchors.map(
      (anchor: IAutoMovieSoftAnchor): number => anchor.particle,
    ),
  );
  const validate: ReturnType<typeof prepareSoftBodyBoundaryValidation> =
    prepareSoftBodyBoundaryValidation(domain, authored, externalCapsules);
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(
      domain,
      state,
      authored,
      externalCapsules.length > 0,
      topology,
    );
  return (
    initial: IAutoMovieSoftBodyBoundarySample,
  ): AutoMoviePhysicsSoftBody.ISoftBodyBoundaryIntegration => {
    validate(initial, 0);
    validateSoftBodyStep(domain, 0);
    let run: ISoftBodyIntegrator = begin(initial);
    const store: IStepStore = prepareStepStore<ISoftBodyCheckpoint>(
      `soft body "${domain.id}"`,
      domain.solver.maxSteps,
      softBodyParticleCount(domain) * SOFT_BODY_PARTICLE_BYTES,
      history,
      {
        get step(): number {
          return run.step;
        },
        reset: (): void => {
          run = begin(initial);
        },
        save: (into: ISoftBodyCheckpoint | undefined): ISoftBodyCheckpoint =>
          run.save(into),
        load: (kept: ISoftBodyCheckpoint, step: number): void =>
          run.load(kept, step),
      },
    );
    let rethrow: (() => never) | undefined;
    return {
      get step(): number {
        return run.step;
      },
      read: (): IAutoMovieSoftBodyState => {
        rethrow?.();
        return run.read();
      },
      advance: (
        boundary: IAutoMovieSoftBodyBoundarySample,
        observer: IAutoMovieSoftBodyObserver | null = null,
      ): void => {
        rethrow?.();
        const next: number = run.step + 1;
        validateSoftBodyStep(domain, next);
        validate(boundary, next);
        store.record();
        try {
          run.advance(boundary, observer);
        } catch (reason) {
          if (run.step !== next)
            rethrow = (): never => {
              throw reason;
            };
          throw reason;
        }
      },
      invalidate: (from: number): void => {
        rethrow?.();
        if (!Number.isSafeInteger(from) || from < 1)
          throw new RangeError(
            `soft body "${domain.id}" cannot solve again from step ${from}: a revised boundary starts at step 1 or later`,
          );
        store.invalidate(from);
      },
    };
  };
}
