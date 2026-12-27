import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { expandInputs } from "./expandInputs.ts";

/** Expand the same command line for the runner and for the independent check of its output. */
export function planInputs(
  workload: Pick<IMotionWorkload, "inputs" | "cases">,
  given: readonly string[],
): planInputs.IPlan[] {
  const chosen: IMotionWorkload.IInputs = Object.fromEntries(
    given.map((text: string): [string, string[]] => {
      const match: RegExpExecArray | null = /^([a-zA-Z]+)=(.+)$/u.exec(text);
      if (match === null)
        throw new Error(`Expected --input name=value,value and not ${text}`);
      return [match[1]!, match[2]!.split(",")];
    }),
  );
  const inputs = expandInputs(workload.inputs, chosen);
  if (!inputs.length) throw new Error("The workload has no inputs");
  return inputs.map((input): planInputs.IPlan => {
    const labels = workload.cases?.(input) ?? [undefined];
    if (!labels.length || new Set(labels).size !== labels.length)
      throw new Error(`Expected distinct cases for ${JSON.stringify(input)}`);
    return { input, labels };
  });
}

/** What the runner owes the comparison for each input. */
export declare namespace planInputs {
  /** One input and its cases in request order. */
  export interface IPlan {
    readonly input: IMotionWorkload.IInput;
    readonly labels: readonly (string | undefined)[];
  }
}
