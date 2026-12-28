import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrops,
  IAutoMovieFluidState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { prepareFluidDrops } from "../fluid-drops/prepareFluidDrops";
import { fluidDomainStep } from "../fluid-solver/fluidDomainStep";
import { prepareFluidDomainReplay } from "../fluid-solver/prepareFluidDomainReplay";

/** Bind the drops of a domain to seconds of its clock, and tell a second at which they are not solved. */
export function prepareDropsAt(
  domain: IAutoMovieFluidDomain,
): (
  elapsed: number,
) => IAutoMovieStagingResult<IAutoMovieFluidDrops, IAutoMovieFluidDrops> {
  const replay: (step: number) => IAutoMovieFluidState = prepareFluidDomainReplay(
    domain,
  );
  let lastStep: number = -1;
  let lastDepths: readonly number[] | null = null;
  const depthAt = (cell: number, birthTime: number): number => {
    const birthStep: number = fluidDomainStep(domain, birthTime);
    if (birthStep !== lastStep || lastDepths === null) {
      lastDepths = replay(birthStep).depth;
      lastStep = birthStep;
    }
    return lastDepths[cell]!;
  };
  const sample: (state: IAutoMovieFluidState) => IAutoMovieFluidDrops = prepareFluidDrops(
    domain,
    depthAt,
  );
  return (elapsed) => {
    const asked: number = fluidDomainStep(domain, elapsed);
    const state: IAutoMovieFluidState = replay(asked);
    const early: boolean = elapsed < 0;
    // A clock that ends stops at its last step, and a fluid that outgrows its numbers at the one before.
    const ends: boolean = state.step === domain.solver.maxSteps;
    return answerWith(
      sample(state),
      early || state.step < asked
        ? [createFinding(
            "AutoMoviePhysicsFluid.prepareDrops",
            "range",
            elapsed,
            "a second from the begin of the fluid to its last step",
            early
              ? `Second ${elapsed} lies before the fluid "${domain.id}" begins. Its drops are those of the begin.`
              : `The fluid "${domain.id}" is solved up to second ${state.time}, ${ends ? "the last step of its clock" : "behind which no number holds it"}. Its drops at second ${elapsed} are those of there.`,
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
