import type {
  IAutoMovieMotionHumanOutput,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPlan,
} from "@automovie/interface";

import { compileMotionProgram } from "../motion-compiler/compileMotionProgram";

let plan: IAutoMovieMotionPlan | undefined;

/**
 * The pickup's grip, lift and carry played over its carrier.
 * Each occurrence binds its own cut table.
 */
export function compilePickUpAction(
  context: IAutoMovieMotionPickUpBinding["context"],
  options: Pick<IAutoMovieMotionPickUpBinding, "interrupts">,
): IAutoMovieMotionHumanOutput["value"] {
  if (plan === undefined) {
    const compiled: ReturnType<typeof compileMotionProgram> = compileMotionProgram(
      {
        roots: [
          {
            name: "pickUp",
            parameters: [{ type: "pickUp", name: "action" }],
            commands: [
              {
                type: "solve",
                source: "admit lift",
                law: { type: "pickUpLift", action: "action" },
              },
              {
                type: "solve",
                source: "grasp and lift",
                law: { type: "pickUp", lift: 0 },
              },
            ],
            outputs: [1],
          },
        ],
      },
    );
    if (!compiled.success)
      throw new Error("Invalid built-in pickup.", { cause: compiled.errors });
    plan = compiled.value;
  }
  const bound: ReturnType<typeof plan.bind> = plan.bind([
    {
      type: "pickUp",
      name: "action",
      context,
      get interrupts() {
        return options.interrupts;
      },
    },
  ]);
  if (!bound.success || bound.value[0]?.type !== "human")
    throw new Error("The built-in pickup lost its action.", { cause: bound });
  return bound.value[0].value;
}
