import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFreedomChoiceChosen } from "../../posture/internal/humanFreedomChoiceChosen";
import { prepareStrikingReachMiss } from "./prepareStrikingReachMiss";

/**
 * Choose within the authored freedoms by physical fit. A named pose refusal
 * excludes its candidate.
 */
export function prepareStrikingChosenRoll(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const miss: ReturnType<typeof prepareStrikingReachMiss> = prepareStrikingReachMiss(
    context,
    tool,
    back,
  );
  return (
    props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const { frame, tried, freedoms, posture } = props;
    return frame(
      humanFreedomChoiceChosen({
        tried,
        freedoms,
        judge: (values: readonly number[]): number[] => {
          const posed: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
            frame(values);
          try {
            const current: IAutoMovieMotionHumanPosture =
              typeof posture === "function" ? posture(posed) : posture;
            return [miss(posed, current)];
          } catch (error) {
            if (error instanceof AutoMovieMotionHumanRefusal)
              return [Infinity];
            throw error;
          }
        },
      }).values,
    );
  };
}
