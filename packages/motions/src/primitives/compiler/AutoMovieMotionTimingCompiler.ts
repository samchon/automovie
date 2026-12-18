import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileHumanBeatClock } from "../../internal/beat-clock/compileHumanBeatClock";
import { compilePacedHumanPhases } from "../../internal/motion-compiler/timing/compilePacedHumanPhases";
import { prepareHumanPhaseProgress } from "../../internal/phase-clock/prepareHumanPhaseProgress";

/** Compile fixed phase inputs separately from a performer's live clock. */
export namespace AutoMovieMotionTimingCompiler {
  /** Bind the source and meter now. Observe cues only when the occurrence enters. */
  export function beats(
    props: IAutoMovieMotionHumanPhases.IBeats,
  ): (context: IAutoMovieMotionHumanActionContext) => IAutoMovieResult<
    IAutoMovieMotionHumanPhasesBeats,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPhasesBeats | null
  > {
    return compileHumanBeatClock(props);
  }

  /** Prepare the fixed scalar span before reading any progress samples. */
  export function progress(
    props: Omit<IAutoMovieMotionHumanPhases.IProgress, "value">,
  ): IAutoMovieResult<(value: number) => number, IAutoMovieMotionError, null> {
    return prepareHumanPhaseProgress(props);
  }

  /**
   * Bind a live preparation to the placement driver. Each attempt supplies
   * its settled context and a conversion of nominal seconds to fixed seconds.
   * No observation runs until the returned plan receives an occurrence.
   */
  export function paced<P extends object, Motion, Fallback>(
    prepare: (
      entered: IAutoMovieMotionHumanActionContext<P>,
      scale: (seconds: number) => number,
    ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
  ): (context: IAutoMovieMotionHumanActionContext<P>) =>
    IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null> {
    return compilePacedHumanPhases(prepare);
  }
}
