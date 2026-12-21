import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanTool } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanTool";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/** Repeated work from the entered support with the working hand already occupied. */
export namespace AutoMovieMotionHumanToolUse {
  /** Keep the tool gripped from approach through recovery, including every contact. */
  export function useTool(props: AutoMovieMotionHumanTool.ICycles): Play {
    const { side, prop } = props;
    const { clock, operation } = AutoMovieMotionHumanTool.cycles(props);
    return {
      name: "useTool",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "work", over: ["base"], chained: true }],
        policy: { decisive: "ready" },
      },
      binding: {
        timing: clock,
        groups: {
          work: [
            AutoMovieMotionHumanCustody.tool({ prop, side, tip: props.site ?? "face", from: "grip" }),
            AutoMovieMotionHumanCustody.prepareCarry({ prop, sides: [side], start: "start", end: "end" }),
            operation,
          ],
        },
      },
    };
  }

  /** Place the same tool declaration on a performer's chain. */
  export function useToolPlaying(props: AutoMovieMotionHumanTool.ICycles): Play {
    return useTool(props);
  }
}
