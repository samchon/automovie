import type { HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/**
 * One candidate's try: the stance it reaches, or the refusal of its reach.
 */
export interface IReached<Stance> {
  stance: Stance | undefined;
  refused: HumanMotionAbort | undefined;
}
