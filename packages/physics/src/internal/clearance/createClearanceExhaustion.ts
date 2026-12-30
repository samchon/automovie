import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { clearanceFinding } from "./clearanceFinding";

interface IExhaustionState {
  pair: number;
  uncertainty: number | undefined;
  warnings:
    | IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[]
    | undefined;
  readonly onExhausted: (uncertainty: number) => void;
}

/** Record each exhausted reading at its position in the caller's list. */
export function createClearanceExhaustion(): IExhaustionState {
  const state: IExhaustionState = {
    pair: 0,
    uncertainty: undefined,
    warnings: undefined,
    onExhausted: (uncertainty: number): void => {
      state.uncertainty = uncertainty;
      state.warnings ??= [];
      state.warnings.push({
        ...clearanceFinding("AutoMoviePhysicsClearanceReading.read", {
          kind: "undecided",
          segments: ["pairs", state.pair],
          value: uncertainty,
          expected: "Surface clearance refinement converged within the touch band",
          reason: `Pair ${state.pair} exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
          fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
        }),
        severity: "warning",
      });
    },
  };
  return state;
}
