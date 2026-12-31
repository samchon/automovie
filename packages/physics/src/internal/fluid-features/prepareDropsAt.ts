import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import type { IFluidMoment } from "../fluid-drops/IFluidMoment";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import type { IEmitterDepths } from "./IEmitterDepths";
import { prepareEmitterDepths } from "./prepareEmitterDepths";

/**
 * Bind the drops of a domain to seconds of its clock, and tell a second at which they are not solved.
 *
 * Steps are solved when they are asked, so the domain is copied: a later edit of it would
 * otherwise reach only the steps that are not solved yet. A feature owns
 * its snapshot and may supply just the steps it solves, including step zero
 * alone for a static feature.
 */
export function prepareDropsAt(
  declared: IAutoMovieFluidDomain,
  shared?: (asked: number) => IAutoMovieFluidDrops | undefined,
): (
  elapsed: number,
) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops> {
  // A feature has already copied this domain and owns its replay.
  const domain: IAutoMovieFluidDomain = shared ? declared : structuredClone(declared);
  const { maxSteps } = domain.solver;
  let sample = shared === undefined ? bindEmitters(domain) : undefined;
  return (elapsed) => {
    const asked: number = fluidDomainStep(domain, elapsed);
    let drops = shared?.(asked);
    if (drops === undefined) {
      sample ??= bindEmitters(domain);
      drops = sample(asked);
    }
    const { step } = drops;
    const early: boolean = elapsed < 0;
    const ends: boolean = step === maxSteps;
    return answerWith(
      drops,
      early || step < asked
        ? [createFinding(
            "AutoMoviePhysicsFluid.prepareDrops",
            "range",
            elapsed,
            "a second from the begin of the fluid to its last step",
            early
              ? `Second ${elapsed} lies before the fluid "${domain.id}" begins. Its drops are those of the begin.`
              : `The fluid "${domain.id}" is solved up to second ${drops.time}, ${ends ? "the last step of its clock" : "behind which no number holds it"}. Its drops at second ${elapsed} are those of there.`,
            early
              ? "Ask from second 0 on."
              : ends
                ? "Raise the last step of its solver, or ask an earlier second."
                : "Shorten the step of its solver, or lower what flows in.",
          )]
        : [],
    );
  };
}

/** A drops-only request needs emitter depths but no display surface. */
function bindEmitters(domain: IAutoMovieFluidDomain): (asked: number) => IAutoMovieFluidDrops {
  const { fixedStepDuration } = domain.solver;
  const { reach, depthAt }: IEmitterDepths = prepareEmitterDepths(domain);
  const sample: (state: IFluidMoment) => IAutoMovieFluidDrops = prepareFluidDrops(
    domain,
    (cell, birthTime) => depthAt(cell, fluidDomainStep(domain, birthTime)),
  );
  return (asked) => {
    const step = reach(asked);
    return sample({ domain: domain.id, step, time: step * fixedStepDuration, depth: [] });
  };
}
