import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { playHumanOperand } from "./playHumanOperand";

/**
 * Compile one declared operation over the entered body on fixed phases.
 *
 * @param context The performer and the scene.
 * @param operation The operation's `type`.
 * @param declared The operation.
 * @param phases The phases in order, each with its seconds or the length the
 *   operation declares.
 * @returns The prepared motion, or the compiler's findings.
 */
export function compileHumanOperand(
  context: IAutoMovieMotionHumanActionContext,
  operation: string,
  declared: unknown,
  phases: readonly playHumanOperand.IPhase[],
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  return AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<string>({
      phases: phases.map(({ length, ...phase }) => ({
        fixed: true,
        event: false,
        ...phase,
        length: typeof length === "function" ? length([declared]) : length,
      })),
    }),
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation, index: 0 } as never],
    policy: {},
  })(context, { operands: [declared as never] });
}
